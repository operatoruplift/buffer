import 'server-only';
import { fundingBoardFromSources, type FetchResult, type FundingBoard, type FundingInputs } from '@/lib/funding-board';

const VELOCITY = 'https://data.velocity.exchange';
const PACIFICA_PRICES = 'https://api.pacifica.fi/api/v1/info/prices';
const PHOENIX_FUNDING = 'https://perp-api.phoenix.trade/v1/funding';
const HYPERLIQUID_INFO = 'https://api.hyperliquid.xyz/info';
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_RESPONSE_CHARS = 2_000_000;
const SYMBOL = /^[A-Z0-9]{1,20}-PERP$/;

export interface FundingLoadOptions {
  fetch?: typeof fetch;
  now?: () => Date;
}

async function readBody(response: Response): Promise<FetchResult> {
  if (response.status === 404) return { status: 'missing' };
  if (!response.ok) return { status: 'failed' };
  const type = response.headers.get('content-type');
  if (type && !type.toLowerCase().includes('json')) return { status: 'failed' };
  const length = response.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_RESPONSE_CHARS)) return { status: 'failed' };
  const text = await response.text();
  if (text.length > MAX_RESPONSE_CHARS) return { status: 'failed' };
  try { return { status: 'data', value: JSON.parse(text) as unknown }; }
  catch { return { status: 'failed' }; }
}

async function requestJson(fetchImpl: typeof fetch, url: string, signal: AbortSignal, init?: { method?: 'GET' | 'POST'; body?: string }): Promise<FetchResult> {
  try {
    const response = await fetchImpl(url, {
      method: init?.method ?? 'GET',
      headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
      body: init?.body,
      cache: 'no-store',
      redirect: 'error',
      signal,
    });
    return await readBody(response);
  } catch {
    return { status: 'failed' };
  }
}

/** Reads public funding and liquidation endpoints. Upstream failures stay on their own columns. */
export async function loadFundingBoard(options: FundingLoadOptions = {}): Promise<FundingBoard> {
  const fetchImpl = options.fetch ?? fetch;
  const now = options.now ?? (() => new Date());
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const [velocityFunding, velocityMarkets, velocityLiquidations, pacificaPrices, hyperliquid] = await Promise.all([
      requestJson(fetchImpl, `${VELOCITY}/stats/fundingRates`, controller.signal),
      requestJson(fetchImpl, `${VELOCITY}/stats/markets`, controller.signal),
      requestJson(fetchImpl, `${VELOCITY}/stats/liquidations`, controller.signal),
      requestJson(fetchImpl, PACIFICA_PRICES, controller.signal),
      requestJson(fetchImpl, HYPERLIQUID_INFO, controller.signal, { method: 'POST', body: JSON.stringify({ type: 'metaAndAssetCtxs' }) }),
    ]);
    const symbols = velocityFunding.status === 'data' && velocityFunding.value && typeof velocityFunding.value === 'object' && !Array.isArray(velocityFunding.value)
      && Array.isArray((velocityFunding.value as { markets?: unknown }).markets)
      ? (velocityFunding.value as { markets: unknown[] }).markets.flatMap((item) => {
        const symbol = item && typeof item === 'object' && !Array.isArray(item) ? (item as { symbol?: unknown }).symbol : null;
        return typeof symbol === 'string' && SYMBOL.test(symbol) ? [symbol] : [];
      })
      : [];
    const uniqueSymbols = [...new Set(symbols)];
    const velocitySettlements: FundingInputs['velocitySettlements'] = {};
    const phoenixRates: FundingInputs['phoenixRates'] = {};
    await Promise.all(uniqueSymbols.map(async (symbol) => {
      const base = symbol.slice(0, -5);
      const [settlement, phoenix] = await Promise.all([
        requestJson(fetchImpl, `${VELOCITY}/market/${encodeURIComponent(symbol)}/fundingRates?limit=3`, controller.signal),
        requestJson(fetchImpl, `${PHOENIX_FUNDING}/${encodeURIComponent(base)}/rates?limit=5`, controller.signal),
      ]);
      velocitySettlements[symbol] = settlement;
      phoenixRates[base] = phoenix;
    }));
    return fundingBoardFromSources({
      retrievedAt: now().toISOString(),
      velocityFunding,
      velocityMarkets,
      velocityLiquidations,
      pacificaPrices,
      hyperliquid,
      velocitySettlements,
      phoenixRates,
    });
  } finally {
    clearTimeout(timer);
  }
}
