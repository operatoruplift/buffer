import type { MarketKind } from '@/lib/market-catalog';

export const PAPER_KEY = 'buffer-paper-positions';
export const PAPER_EVENT = 'buffer-paper';
export const PAPER_MAX = 1000;

export type PaperSide = 'long' | 'short' | 'yes' | 'no';
export type PaperOrder = 'market' | 'limit';

export type PaperPosition = {
  id: string;
  marketId: string;
  name: string;
  kind: MarketKind;
  side: PaperSide;
  amount: string;
  leverage: number;
  orderType: PaperOrder;
  entryPrice: string;
  createdAt: string;
};

export function readPaper(): PaperPosition[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(PAPER_KEY) || '[]') as PaperPosition[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writePaper(rows: PaperPosition[]) {
  localStorage.setItem(PAPER_KEY, JSON.stringify(rows));
  window.dispatchEvent(new Event(PAPER_EVENT));
}

export function usedPaper() {
  return readPaper().reduce((sum, row) => sum + Number(row.amount || 0), 0);
}

export type TicketInput = {
  kind: MarketKind;
  side: PaperSide;
  amount: string;
  orderType: PaperOrder;
  limitPrice: string;
  leverage: number;
  markPrice: string;
};

export type TicketEstimate = {
  fill: number;
  fee: number;
  liquidation: number | null;
  reward: number | null;
};

export function ticketError(input: TicketInput, used = 0): string {
  const amount = Number(input.amount);
  if (!input.amount.trim() || !Number.isFinite(amount) || amount <= 0) return 'Enter an amount greater than 0.';
  if (used + amount > PAPER_MAX) return `That is above the ${PAPER_MAX.toLocaleString('en-US')} USDC simulated maximum.`;
  if (input.orderType === 'limit') {
    const limit = Number(input.limitPrice);
    if (!input.limitPrice.trim() || !Number.isFinite(limit) || limit <= 0) return 'Enter a limit price greater than 0.';
  }
  if (input.kind === 'perp' && (!Number.isFinite(input.leverage) || input.leverage < 1 || input.leverage > 20)) return 'Leverage must stay between 1 and 20.';
  return '';
}

/** Illustrative fill math for the simulated ticket. It is not the explorer scenario. */
export function estimateTicket(input: TicketInput): TicketEstimate | null {
  if (ticketError(input)) return null;
  const mark = Number(input.markPrice);
  const amount = Number(input.amount);
  const fill = input.orderType === 'limit' ? Number(input.limitPrice) : mark;
  const notional = input.kind === 'perp' ? amount * input.leverage : amount;
  const fee = notional * 0.0005;
  if (input.kind === 'prediction') {
    const yes = mark;
    const price = input.side === 'no' ? 1 - yes : yes;
    const reward = price > 0 ? amount / price - amount - fee : 0;
    return { fill: price, fee, liquidation: null, reward };
  }
  const liquidation = input.side === 'short'
    ? fill * (1 + 0.9 / input.leverage)
    : fill * (1 - 0.9 / input.leverage);
  return { fill, fee, liquidation, reward: null };
}
