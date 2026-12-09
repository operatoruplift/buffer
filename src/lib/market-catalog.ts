import sample from '@/lib/sample-prices.json';

export type MarketKind = 'perp' | 'prediction';

export type CatalogMarket = {
  id: string;
  symbol: string;
  name: string;
  kind: MarketKind;
  /** Decimal string. Perps are the captured price. Predictions are an implied 0 to 1 price. */
  price: string;
  summary: string;
  rules: string;
};

const PREDICTIONS: CatalogMarket[] = [
  {
    id: 'eth-4k',
    symbol: 'ETH',
    name: 'ETH closes above $4k this month',
    kind: 'prediction',
    price: '0.64',
    summary: 'A yes price of 0.64 from the sample. It is not a live print.',
    rules: 'The question settles on the captured Supra read for ETH at month end. A simulated yes commitment is rewarded only if that read is above $4,000. No funds move.',
  },
  {
    id: 'btc-dominance',
    symbol: 'BTC',
    name: 'BTC dominance under 55% by Friday',
    kind: 'prediction',
    price: '0.41',
    summary: 'A yes price of 0.41 from the sample. It is not a live print.',
    rules: 'The question settles on one source for BTC dominance. A simulated yes commitment is rewarded only if that read is under 55% by Friday. No funds move.',
  },
  {
    id: 'sol-weekly',
    symbol: 'SOL',
    name: 'SOL higher at the weekly close',
    kind: 'prediction',
    price: '0.57',
    summary: 'A yes price of 0.57 from the sample. It is not a live print.',
    rules: 'The question settles on the captured SOL read at the weekly close. A simulated yes commitment is rewarded only if that close is higher. No funds move.',
  },
];

export function listMarkets(): CatalogMarket[] {
  const perps = Object.entries(sample.prices as Record<string, string>).map(([symbol, price]): CatalogMarket => ({
    id: symbol.toLowerCase(),
    symbol,
    name: `${symbol}-PERP`,
    kind: 'perp',
    price,
    summary: `${symbol} perpetual from the captured sample. The number is not a live venue print.`,
    rules: 'Simulated perp only. Size stays fixed until you close the paper position. Buffer does not match an order and does not move funds.',
  }));
  return [...perps, ...PREDICTIONS];
}

export function findMarket(id: string) {
  const key = id.toLowerCase();
  return listMarkets().find(market => market.id === key) ?? null;
}

export function relatedMarkets(id: string, count = 4) {
  const all = listMarkets();
  const current = findMarket(id);
  return all.filter(market => market.id !== current?.id && market.kind === (current?.kind ?? 'perp')).slice(0, count);
}

const WINDOWS = { '1H': 24, '4H': 28, '1D': 48, '1W': 42 } as const;
export type MarketWindow = keyof typeof WINDOWS;
export const MARKET_WINDOWS = Object.keys(WINDOWS) as MarketWindow[];

/** Illustrative path that ends on the captured price. Not a live series. */
export function marketSeries(market: CatalogMarket, window: MarketWindow) {
  const points = WINDOWS[window];
  const end = Number(market.price);
  const seed = market.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const rows = Array.from({ length: points }, (_, index) => {
    const progress = index / (points - 1);
    const wave = Math.sin((index + seed) / 2.6) * end * 0.018 + Math.sin(index / 5.2) * end * 0.008;
    const value = end * (0.94 + 0.06 * progress) + wave;
    return { step: index + 1, value: Math.max(value, end * 0.4) };
  });
  rows[rows.length - 1] = { step: points, value: end };
  const first = rows[0]?.value ?? end;
  const change = first === 0 ? 0 : (end - first) / first;
  return { rows, change };
}
