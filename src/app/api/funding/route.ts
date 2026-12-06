import { clientKey } from '@/server/rate-limit';
import { loadFundingBoard } from '@/server/funding-board';
import type { FundingBoard } from '@/lib/funding-board';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WINDOW_MS = 60_000;
const CLIENT_LIMIT = 30;
const CACHE_MS = 15_000;
const hits = new Map<string, { start: number; count: number }>();
let cached: { expiresAt: number; board: FundingBoard } | null = null;

function allow(request: Request, now: number): boolean {
  if (hits.size > 500) {
    for (const [key, window] of hits) if (now - window.start >= WINDOW_MS) hits.delete(key);
    if (hits.size > 500) hits.clear();
  }
  const key = clientKey(request, 'funding');
  const current = hits.get(key);
  if (!current || now - current.start >= WINDOW_MS) {
    hits.set(key, { start: now, count: 1 });
    return true;
  }
  if (current.count >= CLIENT_LIMIT) return false;
  current.count += 1;
  return true;
}

function json(body: unknown, status = 200, extra?: Record<string, string>): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...extra } });
}

export async function GET(request: Request): Promise<Response> {
  const now = Date.now();
  if (!allow(request, now)) {
    return json({ error: { message: 'Too many funding reads from this connection. Wait a moment and retry.' } }, 429, { 'Retry-After': '60' });
  }
  try {
    if (cached && cached.expiresAt > now && cached.board.sources.some((source) => source.state === 'ready')) return json(cached.board);
    const board = await loadFundingBoard();
    if (board.sources.some((source) => source.state === 'ready')) cached = { expiresAt: now + CACHE_MS, board };
    return json(board);
  } catch {
    return json({ error: { message: 'Funding rates did not load. Please retry.' } }, 502);
  }
}
