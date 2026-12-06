import { describe, expect, it, vi } from 'vitest';
import Decimal from 'decimal.js';

vi.mock('server-only', () => ({}));

import { fundingBoardFromSources, plainDecimal, type FetchResult, type FundingInputs } from '../src/lib/funding-board';
import { loadFundingBoard } from '../src/server/funding-board';

const data = (value: unknown): FetchResult => ({ status: 'data', value });
const failed: FetchResult = { status: 'failed' };

function inputs(overrides: Partial<FundingInputs> = {}): FundingInputs {
  return {
    retrievedAt: '2026-12-06T16:45:00.000Z',
    velocityFunding: data({
      success: true,
      markets: [
        { marketIndex: 0, symbol: 'SOL-PERP', fundingRates: { '24h': '0.001226926', '7d': '0.000073362', '30d': '9', '1y': '9' } },
        { marketIndex: 1, symbol: 'BTC-PERP', fundingRates: { '24h': '-0.002530585', '7d': '-0.001247482' } },
        { marketIndex: 4, symbol: 'NOT-A-MARKET', fundingRates: { '24h': '1' } },
      ],
    }),
    velocityMarkets: data({
      success: true,
      markets: [
        { symbol: 'SOL-PERP', marketType: 'perp', marketIndex: 0, oraclePrice: '62.649855' },
        { symbol: 'BTC-PERP', marketType: 'perp', marketIndex: 1, oraclePrice: '0' },
        { symbol: 'USDT', marketType: 'spot', marketIndex: 0, oraclePrice: '1' },
      ],
    }),
    velocityLiquidations: data({
      success: true,
      stats: { '24h': { count: '0', amount: '0.00' }, '30d': { count: '17840', amount: '87401.02' } },
      records: [
        { ts: 1796574926, txSig: '5vw9kWYdea7tgW7rT4hxRQk3pNzjoby1jjYzNzK29v8ecdLoo5UUKtAbvX1LbC3e7rFioXuxXaHmG3Uck9r4v7er', slot: 478251034, liquidationType: 'liquidatePerp', liquidatePerp_marketIndex: 0, liquidatePerp_oraclePrice: '62.939325', liquidatePerp_baseAssetAmount: '1.660000000', marginFreed: '3.356191' },
        { ts: 1796574000, txSig: '4JjR1waEMhfs3YJh8krELzTU4gtRkfQz2GRjUGzxJZkmzdpxfNp8YH48eSMtrhsPJboy1oLuTvaZRP5MWhVGYqBu', slot: 12, liquidationType: 'liquidatePerp', liquidatePerp_marketIndex: 9, liquidatePerp_oraclePrice: '100', liquidatePerp_baseAssetAmount: '-2', marginFreed: '1' },
        { ts: 1796574900, txSig: '3xRRT8SH933ubsKGLUZyvbUFwZwzMuH8YzuY8PupkPsJhX2LHLEtTcnbBQHFP6pbKUEEDKQixPQf7QhP6AWHx32K', slot: 1, liquidationType: 'liquidateSpot', liquidatePerp_marketIndex: 0, liquidatePerp_oraclePrice: '1', liquidatePerp_baseAssetAmount: '1', marginFreed: '1' },
      ],
    }),
    pacificaPrices: data({
      success: true,
      data: [
        { symbol: 'SOL', funding: '0.0000125', next_funding: '0.0000125', open_interest: '167101.14', timestamp: 1796575377237 },
        { symbol: 'BTC', funding: '-0.00000088', next_funding: '0.00000211', open_interest: '420.07923', timestamp: 1796575377237 },
        { symbol: 'SOL', funding: '9', next_funding: '9', open_interest: '1', timestamp: 1796575377237 },
      ],
    }),
    hyperliquid: data([
      { universe: [{ name: 'SOL' }, { name: 'BTC' }, { name: 'OTHER' }] },
      [{ funding: 0.0000086117 }, { funding: 0.0000125 }, { funding: 'nope' }],
    ]),
    velocitySettlements: {
      'SOL-PERP': data({
        success: true,
        records: [
          { ts: 1796569201, symbol: 'SOL-PERP', fundingRate: '0.000100000', oraclePriceTwap: '60' },
          { ts: 1796572801, symbol: 'SOL-PERP', fundingRate: '0.000766458', oraclePriceTwap: '61.311832' },
        ],
      }),
      'BTC-PERP': data({ success: true, records: [{ ts: 1796572801, symbol: 'BTC-PERP', fundingRate: '1', oraclePriceTwap: '0' }] }),
    },
    phoenixRates: {
      SOL: data({ symbol: 'SOL', rates: [{ timestamp: 1796569200, fundingRatePercentage: '0.009999' }, { timestamp: 1796572800, fundingRatePercentage: '0.001296' }] }),
      BTC: { status: 'missing' },
    },
    ...overrides,
  };
}

describe('funding board normalization', () => {
  it('joins hourly percents and keeps a zero oracle unavailable', () => {
    const board = fundingBoardFromSources(inputs());
    expect(board.rows.map((row) => row.market)).toEqual(['SOL-PERP', 'BTC-PERP']);
    const sol = board.rows[0];
    const expected = new Decimal('0.000766458').div('61.311832').mul(100);
    expect(sol.velocityLast?.percentPerHour).toBe(plainDecimal(expected));
    expect(sol.velocityLast?.payer).toBe('longs');
    expect(sol.velocityLast?.settledAt).toBe(new Date(1796572801 * 1000).toISOString());
    expect(sol.velocityAverage24h).toBe('0.001226926');
    expect(sol.velocityAverage7d).toBe('0.000073362');
    expect(sol.oraclePrice).toBe('62.649855');
    expect(sol.pacificaNext?.percentPerHour).toBe('0.00125');
    expect(sol.pacificaNext?.eightHourRestatement).toBe('0.01');
    expect(sol.pacificaOpenInterestUsd).toBe('167101.14');
    expect(sol.phoenixLast?.percentPerHour).toBe('0.001296');
    expect(sol.hyperliquid?.percentPerHour).toBe(plainDecimal(new Decimal('0.0000086117').mul(100)));
    expect(sol.hyperliquid?.settledAt).toBeNull();
    expect(sol.solanaSpread?.highest).toEqual(['Phoenix']);
    expect(sol.solanaSpread?.lowest).toEqual(['Pacifica']);

    const btc = board.rows[1];
    expect(btc.velocityLast).toBeNull();
    expect(btc.oraclePrice).toBeNull();
    expect(btc.velocityAverage24h).toBe('-0.002530585');
    expect(btc.pacificaNext?.percentPerHour).toBe('0.000211');
    expect(btc.pacificaLast?.payer).toBe('shorts');
    expect(btc.phoenixLast).toBeNull();
    expect(btc.hyperliquid?.percentPerHour).toBe('0.00125');
    expect(board.sources.find((source) => source.id === 'velocity')?.state).toBe('ready');
  });

  it('keeps an exact zero print and does not treat a missing field as zero', () => {
    const board = fundingBoardFromSources(inputs({
      pacificaPrices: data({ success: true, data: [{ symbol: 'SOL', funding: '0', next_funding: '', open_interest: '0', timestamp: 1796575377237 }] }),
    }));
    expect(board.rows[0].pacificaLast?.percentPerHour).toBe('0');
    expect(board.rows[0].pacificaLast?.payer).toBe('flat');
    expect(board.rows[0].pacificaNext).toBeNull();
    expect(board.rows[0].pacificaOpenInterestUsd).toBe('0');
  });

  it('lists perp liquidation prints and drops other types', () => {
    const board = fundingBoardFromSources(inputs());
    expect(board.liquidations).toHaveLength(2);
    expect(board.liquidations[0]).toMatchObject({
      market: 'SOL-PERP',
      side: 'long',
      baseSize: '1.66',
      oraclePrice: '62.939325',
      notionalUsd: plainDecimal(new Decimal('1.66').mul('62.939325')),
      marginFreedUsd: '3.356191',
    });
    expect(board.liquidations[1]).toMatchObject({ market: 'market 9', side: 'short', baseSize: '2' });
    expect(board.liquidationStats).toEqual({ dayCount: '0', dayAmountUsd: '0', monthCount: '17840', monthAmountUsd: '87401.02' });
  });

  it('fails closed when a source is unreadable', () => {
    const board = fundingBoardFromSources(inputs({
      velocityFunding: data({ success: false, markets: [{ marketIndex: 0, symbol: 'SOL-PERP', fundingRates: { '24h': '0' } }] }),
      pacificaPrices: failed,
      hyperliquid: data({ not: 'the shape' }),
      velocityLiquidations: data('<html>'),
    }));
    expect(board.rows).toEqual([]);
    expect(board.liquidations).toEqual([]);
    expect(board.sources.find((source) => source.id === 'velocity')).toMatchObject({ state: 'unavailable' });
    expect(board.sources.find((source) => source.id === 'pacifica')).toMatchObject({ state: 'unavailable' });
    expect(board.sources.find((source) => source.id === 'phoenix')?.detail).toMatch(/Velocity market list/);
    expect(board.sources.find((source) => source.id === 'hyperliquid')).toMatchObject({ state: 'unavailable' });
    expect(JSON.stringify(board)).not.toContain('"percentPerHour":"0"');
  });
});

describe('funding board loader', () => {
  it('reads the public endpoints and skips a venue overview dump', async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.endsWith('/stats/fundingRates')) return Response.json({ success: true, markets: [{ marketIndex: 0, symbol: 'SOL-PERP', fundingRates: { '24h': '0.00125', '7d': '0.00125' } }] });
      if (url.endsWith('/stats/markets')) return Response.json({ success: true, markets: [{ symbol: 'SOL-PERP', marketType: 'perp', marketIndex: 0, oraclePrice: '62' }] });
      if (url.endsWith('/stats/liquidations')) return Response.json({ success: true, stats: { '24h': { count: '0', amount: '0' }, '30d': { count: '1', amount: '2' } }, records: [] });
      if (url.endsWith('/info/prices')) return Response.json({ success: true, data: [{ symbol: 'SOL', funding: '0.0000125', next_funding: '0.0000125', open_interest: '10', timestamp: 1796575377237 }] });
      if (url.endsWith('/info')) return Response.json([{ universe: [{ name: 'SOL' }] }, [{ funding: '0.0000125' }]]);
      if (url.endsWith('/SOL-PERP/fundingRates?limit=3')) return Response.json({ success: true, records: [{ ts: 1796572801, symbol: 'SOL-PERP', fundingRate: '0.000775', oraclePriceTwap: '62' }] });
      if (url.endsWith('/SOL/rates?limit=5')) return new Response('missing', { status: 404, headers: { 'content-type': 'application/json' } });
      return new Response('nope', { status: 500, headers: { 'content-type': 'text/html' } });
    };
    const board = await loadFundingBoard({ fetch: fetchImpl, now: () => new Date('2026-12-06T16:45:00.000Z') });
    const urls = calls.map((call) => call.url);
    expect(urls).toContain('https://data.velocity.exchange/stats/fundingRates');
    expect(urls).toContain('https://api.pacifica.fi/api/v1/info/prices');
    expect(urls).toContain('https://perp-api.phoenix.trade/v1/funding/SOL/rates?limit=5');
    expect(urls.some((url) => url.includes('/funding/overview'))).toBe(false);
    const hyperliquid = calls.find((call) => call.url === 'https://api.hyperliquid.xyz/info');
    expect(hyperliquid?.init?.method).toBe('POST');
    expect(hyperliquid?.init?.body).toBe(JSON.stringify({ type: 'metaAndAssetCtxs' }));
    expect(hyperliquid?.init?.redirect).toBe('error');
    expect(board.retrievedAt).toBe('2026-12-06T16:45:00.000Z');
    expect(board.rows[0].velocityLast?.percentPerHour).toBe(plainDecimal(new Decimal('0.000775').div('62').mul(100)));
    expect(board.rows[0].pacificaNext?.percentPerHour).toBe('0.00125');
    expect(board.rows[0].phoenixLast).toBeNull();
    expect(board.rows[0].hyperliquid?.percentPerHour).toBe('0.00125');
    expect(board.sources.find((source) => source.id === 'phoenix')?.state).toBe('ready');
  });

  it('keeps the other venues when one request fails', async () => {
    const fetchImpl: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/stats/fundingRates')) return Response.json({ success: true, markets: [{ marketIndex: 0, symbol: 'ETH-PERP', fundingRates: { '24h': '0.00125', '7d': '0.001' } }] });
      if (url.includes('/ETH-PERP/fundingRates')) return new Response('down', { status: 503, headers: { 'content-type': 'text/plain' } });
      if (url.endsWith('/ETH/rates?limit=5')) return Response.json({ symbol: 'ETH', rates: [{ timestamp: 1796572800, fundingRatePercentage: '-0.0004' }] });
      return new Response('down', { status: 503, headers: { 'content-type': 'application/json' } });
    };
    const board = await loadFundingBoard({ fetch: fetchImpl, now: () => new Date('2026-12-06T16:45:00.000Z') });
    expect(board.rows).toHaveLength(1);
    expect(board.rows[0].velocityLast).toBeNull();
    expect(board.rows[0].velocityAverage24h).toBe('0.00125');
    expect(board.rows[0].phoenixLast?.payer).toBe('shorts');
    expect(board.rows[0].pacificaNext).toBeNull();
    expect(board.sources.find((source) => source.id === 'pacifica')?.state).toBe('unavailable');
    expect(board.sources.find((source) => source.id === 'velocity')?.state).toBe('ready');
  });
});
