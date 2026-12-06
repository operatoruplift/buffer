import Decimal from 'decimal.js';

/**
 * Public hourly funding for Velocity perpetual markets, joined to Pacifica,
 * Phoenix, and a Hyperliquid reference, plus recent Velocity liquidation prints.
 *
 * Units were checked against live public responses on 6 December 2026:
 * - Velocity `/stats/fundingRates` averages are already percent per hour.
 *   A settlement's quote `fundingRate` divided by `oraclePriceTwap`, times 100,
 *   lands on that same percent scale (about 0.00125 for a 0.00125% hour).
 * - Pacifica `funding` and `next_funding` are fractions per hourly epoch.
 * - Phoenix `fundingRatePercentage` is percent per hour, and prints are hourly.
 * - Hyperliquid `funding` is a fraction per hour. Hyperliquid does not settle
 *   on Solana. It is a reference rate only.
 *
 * A missing or unreadable number stays null. It is never replaced with zero.
 */

export const FUNDING_METHOD = [
  'Velocity averages are percent per hour from GET /stats/fundingRates.',
  'Velocity last hour uses the newest record from GET /market/{symbol}/fundingRates. Percent per hour equals fundingRate divided by oraclePriceTwap, times 100. A zero or missing oracle leaves that cell unavailable.',
  'Pacifica funding and next_funding are fractions per hour from GET /api/v1/info/prices. Percent per hour equals the fraction times 100. Open interest is that response\'s USD figure.',
  'Phoenix fundingRatePercentage is percent per hour from GET /v1/funding/{base}/rates. The newest timestamp in the response is used. Prints an hour apart were observed.',
  'Hyperliquid funding is an hourly fraction from the public info request metaAndAssetCtxs. Percent per hour equals the fraction times 100. Hyperliquid is a reference. It is not a Solana venue.',
  'A positive percent means longs pay shorts for that hour. A negative percent means shorts pay longs. A zero print stays zero.',
  'The 8 hour figure is the hourly percent times 8. It is a restatement, not a rate any venue settled.',
  'The Solana spread compares Velocity\'s last hour, Pacifica\'s next hour, and Phoenix\'s last hour. Those prints do not share one timestamp.',
  'Liquidations are liquidatePerp records from GET /stats/liquidations, newest first. Positive base is a long in Velocity\'s position record. Notional is the absolute base times that record\'s oracle price. The 24 hour and 30 day counts are the endpoint\'s own stats.',
] as const;

export type Payer = 'longs' | 'shorts' | 'flat';

export interface FundingPrint {
  percentPerHour: string;
  eightHourRestatement: string;
  settledAt: string | null;
  payer: Payer;
}

export interface SolanaSpread {
  highest: string[];
  lowest: string[];
}

export interface FundingRow {
  market: string;
  base: string;
  marketIndex: number;
  oraclePrice: string | null;
  velocityLast: FundingPrint | null;
  velocityAverage24h: string | null;
  velocityAverage7d: string | null;
  pacificaLast: FundingPrint | null;
  pacificaNext: FundingPrint | null;
  pacificaOpenInterestUsd: string | null;
  phoenixLast: FundingPrint | null;
  hyperliquid: FundingPrint | null;
  solanaSpread: SolanaSpread | null;
}

export interface LiquidationRow {
  at: string;
  market: string;
  side: 'long' | 'short';
  baseSize: string;
  oraclePrice: string;
  notionalUsd: string | null;
  marginFreedUsd: string | null;
  signature: string;
  slot: number | null;
}

export interface LiquidationStats {
  dayCount: string | null;
  dayAmountUsd: string | null;
  monthCount: string | null;
  monthAmountUsd: string | null;
}

export interface SourceReport {
  id: 'velocity' | 'pacifica' | 'phoenix' | 'hyperliquid' | 'liquidations';
  label: string;
  state: 'ready' | 'unavailable';
  detail: string;
}

export interface FundingBoard {
  retrievedAt: string;
  rows: FundingRow[];
  liquidations: LiquidationRow[];
  liquidationStats: LiquidationStats;
  sources: SourceReport[];
}

export type FetchResult =
  | { status: 'data'; value: unknown }
  | { status: 'missing' }
  | { status: 'failed' };

export interface FundingInputs {
  retrievedAt: string;
  velocityFunding: FetchResult;
  velocityMarkets: FetchResult;
  velocityLiquidations: FetchResult;
  pacificaPrices: FetchResult;
  hyperliquid: FetchResult;
  /** Keyed by Velocity symbol, for example SOL-PERP. */
  velocitySettlements: Record<string, FetchResult>;
  /** Keyed by base asset, for example SOL. */
  phoenixRates: Record<string, FetchResult>;
}

const EMPTY_STATS: LiquidationStats = { dayCount: null, dayAmountUsd: null, monthCount: null, monthAmountUsd: null };
const SYMBOL = /^[A-Z0-9]{1,20}-PERP$/;
const BASE = /^[A-Z0-9]{1,20}$/;
const SIGNATURE = /^[1-9A-HJ-NP-Za-km-z]{32,88}$/;

export function plainDecimal(value: Decimal): string {
  const text = value.toFixed(12);
  const trimmed = text.includes('.') ? text.replace(/0+$/, '').replace(/\.$/, '') : text;
  return trimmed === '-0' ? '0' : trimmed;
}

export function parseDecimal(value: unknown): Decimal | null {
  let text: string;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    text = value.toString();
  } else if (typeof value === 'string') text = value.trim();
  else return null;
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return null;
  try {
    const parsed = new Decimal(text);
    return parsed.isFinite() ? parsed : null;
  } catch {
    return null;
  }
}

/** Decimal.js reports zero as positive because its sign bit is +1. */
function isAboveZero(value: Decimal | null): boolean {
  return Boolean(value && value.isFinite() && value.gt(0));
}

function payerOf(value: Decimal): Payer {
  if (value.isZero()) return 'flat';
  return value.isPositive() ? 'longs' : 'shorts';
}

function printFromPercent(percent: Decimal, settledAt: string | null): FundingPrint {
  return {
    percentPerHour: plainDecimal(percent),
    eightHourRestatement: plainDecimal(percent.mul(8)),
    settledAt,
    payer: payerOf(percent),
  };
}

function isoFromUnix(value: unknown, unit: 's' | 'ms'): string | null {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : null;
  if (parsed === null || !Number.isFinite(parsed)) return null;
  const ms = unit === 's' ? parsed * 1000 : parsed;
  if (ms < Date.UTC(2020, 0, 1) || ms > Date.UTC(2100, 0, 1)) return null;
  return new Date(ms).toISOString();
}

function readIndex(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 10_000 ? value : null;
}

function objectRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

interface VelocityMarket {
  marketIndex: number;
  symbol: string;
  base: string;
  average24h: string | null;
  average7d: string | null;
}

function readVelocityFunding(value: unknown): { markets: VelocityMarket[] } | null {
  const body = objectRecord(value);
  if (!body || body.success !== true || !Array.isArray(body.markets)) return null;
  const markets: VelocityMarket[] = [];
  const seen = new Set<string>();
  for (const item of body.markets) {
    const market = objectRecord(item);
    if (!market || typeof market.symbol !== 'string' || !SYMBOL.test(market.symbol) || seen.has(market.symbol)) continue;
    const marketIndex = readIndex(market.marketIndex);
    if (marketIndex === null) continue;
    const rates = objectRecord(market.fundingRates);
    const day = rates ? parseDecimal(rates['24h']) : null;
    const week = rates ? parseDecimal(rates['7d']) : null;
    seen.add(market.symbol);
    markets.push({
      marketIndex,
      symbol: market.symbol,
      base: market.symbol.slice(0, -5),
      average24h: day ? plainDecimal(day) : null,
      average7d: week ? plainDecimal(week) : null,
    });
  }
  markets.sort((a, b) => a.marketIndex - b.marketIndex || a.symbol.localeCompare(b.symbol));
  return { markets };
}

function readOracleMap(value: unknown): Map<string, { oracle: string | null; marketIndex: number | null }> | null {
  const body = objectRecord(value);
  if (!body || body.success !== true || !Array.isArray(body.markets)) return null;
  const map = new Map<string, { oracle: string | null; marketIndex: number | null }>();
  for (const item of body.markets) {
    const market = objectRecord(item);
    if (!market || typeof market.symbol !== 'string' || !SYMBOL.test(market.symbol) || market.marketType !== 'perp' || map.has(market.symbol)) continue;
    const oracle = parseDecimal(market.oraclePrice);
    map.set(market.symbol, { oracle: oracle && isAboveZero(oracle) ? plainDecimal(oracle) : null, marketIndex: readIndex(market.marketIndex) });
  }
  return map;
}

function newestRecord(records: unknown[]): Record<string, unknown> | null {
  let best: { at: number; row: Record<string, unknown> } | null = null;
  for (const item of records) {
    const row = objectRecord(item);
    if (!row) continue;
    const at = typeof row.ts === 'number' ? row.ts : typeof row.timestamp === 'number' ? row.timestamp : null;
    if (at === null || !Number.isFinite(at)) continue;
    if (!best || at > best.at) best = { at, row };
  }
  return best?.row ?? null;
}

function readVelocitySettlement(value: unknown, symbol: string): FundingPrint | null {
  const body = objectRecord(value);
  if (!body || body.success !== true || !Array.isArray(body.records)) return null;
  const row = newestRecord(body.records.filter((item) => objectRecord(item)?.symbol === symbol));
  if (!row) return null;
  const quote = parseDecimal(row.fundingRate);
  const oracle = parseDecimal(row.oraclePriceTwap);
  if (!quote || !oracle || !isAboveZero(oracle)) return null;
  const percent = quote.div(oracle).mul(100);
  if (!percent.isFinite()) return null;
  return printFromPercent(percent, isoFromUnix(row.ts, 's'));
}

interface PacificaMarket {
  last: FundingPrint | null;
  next: FundingPrint | null;
  openInterestUsd: string | null;
}

function readPacifica(value: unknown): Map<string, PacificaMarket> | null {
  const body = objectRecord(value);
  if (!body || body.success !== true || !Array.isArray(body.data)) return null;
  const map = new Map<string, PacificaMarket>();
  for (const item of body.data) {
    const row = objectRecord(item);
    if (!row || typeof row.symbol !== 'string' || !BASE.test(row.symbol) || map.has(row.symbol)) continue;
    const at = isoFromUnix(row.timestamp, 'ms');
    const last = parseDecimal(row.funding);
    const next = parseDecimal(row.next_funding);
    const openInterest = parseDecimal(row.open_interest);
    map.set(row.symbol, {
      last: last ? printFromPercent(last.mul(100), at) : null,
      next: next ? printFromPercent(next.mul(100), at) : null,
      openInterestUsd: !openInterest ? null : openInterest.isZero() ? '0' : openInterest.gt(0) ? plainDecimal(openInterest) : null,
    });
  }
  return map;
}

function readPhoenix(value: unknown, base: string): FundingPrint | null {
  const body = objectRecord(value);
  if (!body || body.symbol !== base || !Array.isArray(body.rates)) return null;
  const row = newestRecord(body.rates);
  if (!row) return null;
  const percent = parseDecimal(row.fundingRatePercentage);
  if (!percent) return null;
  return printFromPercent(percent, isoFromUnix(row.timestamp, 's'));
}

function readHyperliquid(value: unknown): Map<string, FundingPrint> | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const meta = objectRecord(value[0]);
  if (!meta || !Array.isArray(meta.universe) || !Array.isArray(value[1]) || meta.universe.length !== value[1].length) return null;
  const map = new Map<string, FundingPrint>();
  meta.universe.forEach((item, index) => {
    const asset = objectRecord(item);
    const ctx = objectRecord(value[1][index]);
    if (!asset || !ctx || typeof asset.name !== 'string' || !BASE.test(asset.name) || map.has(asset.name)) return;
    const fraction = parseDecimal(ctx.funding);
    if (!fraction) return;
    map.set(asset.name, printFromPercent(fraction.mul(100), null));
  });
  return map;
}

function readStatPair(value: unknown): { count: string | null; amount: string | null } {
  const row = objectRecord(value);
  if (!row) return { count: null, amount: null };
  const count = parseDecimal(row.count);
  const amount = parseDecimal(row.amount);
  return { count: count ? plainDecimal(count) : null, amount: amount ? plainDecimal(amount) : null };
}

function readLiquidations(value: unknown, indexToSymbol: Map<number, string>): { rows: LiquidationRow[]; stats: LiquidationStats } | null {
  const body = objectRecord(value);
  if (!body || body.success !== true || !Array.isArray(body.records)) return null;
  const statsBody = objectRecord(body.stats);
  const day = readStatPair(statsBody?.['24h']);
  const month = readStatPair(statsBody?.['30d']);
  const rows: LiquidationRow[] = [];
  for (const item of body.records) {
    const row = objectRecord(item);
    if (!row || row.liquidationType !== 'liquidatePerp') continue;
    const base = parseDecimal(row.liquidatePerp_baseAssetAmount);
    const oracle = parseDecimal(row.liquidatePerp_oraclePrice);
    const at = isoFromUnix(row.ts, 's');
    const marketIndex = readIndex(row.liquidatePerp_marketIndex);
    if (!base || base.isZero() || !oracle || !isAboveZero(oracle) || !at || marketIndex === null) continue;
    if (typeof row.txSig !== 'string' || !SIGNATURE.test(row.txSig)) continue;
    const freed = parseDecimal(row.marginFreed);
    const slot = typeof row.slot === 'number' && Number.isInteger(row.slot) && row.slot >= 0 ? row.slot : null;
    rows.push({
      at,
      market: indexToSymbol.get(marketIndex) ?? `market ${marketIndex}`,
      side: base.isPositive() ? 'long' : 'short',
      baseSize: plainDecimal(base.abs()),
      oraclePrice: plainDecimal(oracle),
      notionalUsd: plainDecimal(base.abs().mul(oracle)),
      marginFreedUsd: freed ? plainDecimal(freed) : null,
      signature: row.txSig,
      slot,
    });
  }
  rows.sort((a, b) => b.at.localeCompare(a.at));
  return {
    rows: rows.slice(0, 10),
    stats: { dayCount: day.count, dayAmountUsd: day.amount, monthCount: month.count, monthAmountUsd: month.amount },
  };
}

function spreadFor(row: Pick<FundingRow, 'velocityLast' | 'pacificaNext' | 'phoenixLast'>): SolanaSpread | null {
  const entries = [
    { venue: 'Velocity', print: row.velocityLast },
    { venue: 'Pacifica', print: row.pacificaNext },
    { venue: 'Phoenix', print: row.phoenixLast },
  ].flatMap((entry) => entry.print ? [{ venue: entry.venue, value: new Decimal(entry.print.percentPerHour) }] : []);
  if (entries.length < 2) return null;
  const highest = entries.reduce((best, entry) => entry.value.greaterThan(best) ? entry.value : best, entries[0].value);
  const lowest = entries.reduce((best, entry) => entry.value.lessThan(best) ? entry.value : best, entries[0].value);
  return {
    highest: entries.filter((entry) => entry.value.eq(highest)).map((entry) => entry.venue),
    lowest: entries.filter((entry) => entry.value.eq(lowest)).map((entry) => entry.venue),
  };
}

function source(id: SourceReport['id'], label: string, state: SourceReport['state'], detail: string): SourceReport {
  return { id, label, state, detail };
}

function marketReadSummary(results: FetchResult[], readyDetail: string, emptyDetail: string, failedDetail: string): { state: SourceReport['state']; detail: string } {
  if (results.length === 0) return { state: 'ready', detail: emptyDetail };
  const failed = results.filter((result) => result.status === 'failed').length;
  const found = results.filter((result) => result.status === 'data').length;
  if (found === 0 && failed > 0) return { state: 'unavailable', detail: failedDetail };
  if (found === 0) return { state: 'ready', detail: emptyDetail };
  return { state: 'ready', detail: readyDetail };
}

export function fundingBoardFromSources(input: FundingInputs): FundingBoard {
  const funding = input.velocityFunding.status === 'data' ? readVelocityFunding(input.velocityFunding.value) : null;
  const oracles = input.velocityMarkets.status === 'data' ? readOracleMap(input.velocityMarkets.value) : null;
  const pacifica = input.pacificaPrices.status === 'data' ? readPacifica(input.pacificaPrices.value) : null;
  const hyperliquid = input.hyperliquid.status === 'data' ? readHyperliquid(input.hyperliquid.value) : null;
  const rows: FundingRow[] = (funding?.markets ?? []).map((market) => {
    const settlement = input.velocitySettlements[market.symbol];
    const phoenix = input.phoenixRates[market.base];
    const pacificaMarket = pacifica?.get(market.base) ?? null;
    const row: FundingRow = {
      market: market.symbol,
      base: market.base,
      marketIndex: market.marketIndex,
      oraclePrice: oracles?.get(market.symbol)?.oracle ?? null,
      velocityLast: settlement?.status === 'data' ? readVelocitySettlement(settlement.value, market.symbol) : null,
      velocityAverage24h: market.average24h,
      velocityAverage7d: market.average7d,
      pacificaLast: pacificaMarket?.last ?? null,
      pacificaNext: pacificaMarket?.next ?? null,
      pacificaOpenInterestUsd: pacificaMarket?.openInterestUsd ?? null,
      phoenixLast: phoenix?.status === 'data' ? readPhoenix(phoenix.value, market.base) : null,
      hyperliquid: hyperliquid?.get(market.base) ?? null,
      solanaSpread: null,
    };
    row.solanaSpread = spreadFor(row);
    return row;
  });

  const indexToSymbol = new Map<number, string>();
  if (oracles) {
    for (const [symbol, market] of oracles) if (market.marketIndex !== null && !indexToSymbol.has(market.marketIndex)) indexToSymbol.set(market.marketIndex, symbol);
  }
  if (funding) for (const market of funding.markets) indexToSymbol.set(market.marketIndex, market.symbol);
  const liquidations = input.velocityLiquidations.status === 'data' ? readLiquidations(input.velocityLiquidations.value, indexToSymbol) : null;

  const listed = funding?.markets ?? [];
  const settlementResults = funding ? listed.map((market) => input.velocitySettlements[market.symbol] ?? { status: 'failed' as const }) : [];
  const phoenixResults = funding ? listed.flatMap((market) => BASE.test(market.base) ? [input.phoenixRates[market.base] ?? { status: 'failed' as const }] : []) : [];
  const settlementSummary = marketReadSummary(settlementResults, 'Velocity settlement prints loaded.', 'No Velocity markets were available for settlement prints.', 'Velocity settlement prints did not load.');
  const phoenixSummary = funding
    ? marketReadSummary(phoenixResults, 'Phoenix funding prints loaded.', 'Phoenix had no funding print for these symbols.', 'Phoenix funding prints did not load.')
    : { state: 'unavailable' as const, detail: 'Phoenix was not compared because the Velocity market list did not load.' };
  const velocityReady = funding !== null;
  const velocityDetail = !velocityReady
    ? input.velocityFunding.status === 'failed' ? 'Velocity average funding rates did not load.' : 'Velocity average funding rates could not be read.'
    : settlementSummary.state === 'unavailable' ? 'Velocity averages loaded. The latest settlement prints did not load.' : 'Velocity hourly funding loaded.';

  const sources: SourceReport[] = [
    source('velocity', 'Velocity', velocityReady ? 'ready' : 'unavailable', velocityDetail),
    source('pacifica', 'Pacifica', input.pacificaPrices.status === 'data' && pacifica ? 'ready' : 'unavailable', input.pacificaPrices.status === 'data' && pacifica ? 'Pacifica hourly funding loaded.' : input.pacificaPrices.status === 'failed' ? 'Pacifica prices did not load.' : 'Pacifica prices could not be read.'),
    source('phoenix', 'Phoenix', phoenixSummary.state, phoenixSummary.detail),
    source('hyperliquid', 'Hyperliquid reference', input.hyperliquid.status === 'data' && hyperliquid ? 'ready' : 'unavailable', input.hyperliquid.status === 'data' && hyperliquid ? 'Hyperliquid reference funding loaded. This venue does not settle on Solana.' : input.hyperliquid.status === 'failed' ? 'Hyperliquid reference funding did not load.' : 'Hyperliquid reference funding could not be read.'),
    source('liquidations', 'Velocity liquidations', input.velocityLiquidations.status === 'data' && liquidations ? 'ready' : 'unavailable', input.velocityLiquidations.status === 'data' && liquidations ? 'Recent Velocity liquidation prints loaded.' : input.velocityLiquidations.status === 'failed' ? 'Velocity liquidation prints did not load.' : 'Velocity liquidation prints could not be read.'),
  ];

  return {
    retrievedAt: input.retrievedAt,
    rows,
    liquidations: liquidations?.rows ?? [],
    liquidationStats: liquidations?.stats ?? EMPTY_STATS,
    sources,
  };
}

export function isFundingBoard(value: unknown): value is FundingBoard {
  const body = objectRecord(value);
  return Boolean(body && typeof body.retrievedAt === 'string' && Array.isArray(body.rows) && Array.isArray(body.liquidations) && Array.isArray(body.sources));
}
