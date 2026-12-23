import 'server-only';
import { createHash } from 'node:crypto';
import { accountServiceUrl } from '@/lib/account-service';

/**
 * Cross-instance rate limiting for live reads.
 *
 * serveRead already keeps an in-process window, which on Vercel is per-lambda
 * and therefore not a limit under concurrency: forty parallel requests each
 * landed on a fresh instance and every one reached mainnet. When Supabase is
 * configured the count lives in Postgres behind a SECURITY DEFINER function
 * guarded by a server-held secret. The key sent is a digest of the client IP,
 * never the address. The database does not store it as sent: it keeps an
 * HMAC-SHA-256 of it under a random key that never leaves the database, and
 * deletes each counter once its window ends, within minutes even when idle
 * (see supabase/migrations/
 * 20261008120000_rate_limit_retention_and_keyed_hash.sql). If the store is
 * unreachable or errors, this returns null and the local window still applies.
 *
 * The secret is posted only to an https *.supabase.co origin, the same pin
 * the monitoring repository applies. Any other configured URL leaves the
 * shared limiter off, so a mistaken or hostile NEXT_PUBLIC_SUPABASE_URL can
 * never receive RATE_LIMIT_SECRET.
 */

/** The database refuses longer windows: the privacy policy's retention period depends on it. */
const WINDOW_SECONDS = 60;
const TIMEOUT_MS = 1500;

export type SharedLimit = { allowed: boolean; retryAfterSeconds: number };

/** The project's own https *.supabase.co origin, or null when the URL is anything else. */
export function supabaseOrigin(value: string): string | null {
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname)) return null;
  return url.origin;
}

function config() {
  const origin = supabaseOrigin(accountServiceUrl());
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  const secret = (process.env.RATE_LIMIT_SECRET ?? '').trim();
  return origin && key && secret ? { origin, key, secret } : null;
}

export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  return `${scope}:${createHash('sha256').update(ip).digest('hex').slice(0, 32)}`;
}

export async function consumeSharedLimit(request: Request, scope: string, limit: number): Promise<SharedLimit | null> {
  const shared = config();
  if (!shared) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${shared.origin}/rest/v1/rpc/consume_rate_limit`, {
      method: 'POST',
      signal: controller.signal,
      headers: { apikey: shared.key, authorization: `Bearer ${shared.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_secret: shared.secret, p_key: clientKey(request, scope), p_limit: limit, p_window_seconds: WINDOW_SECONDS }),
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as Array<{ allowed: boolean; retry_after: number }>;
    const row = rows[0];
    if (!row || typeof row.allowed !== 'boolean') return null;
    return { allowed: row.allowed, retryAfterSeconds: Math.max(1, Number(row.retry_after) || WINDOW_SECONDS) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
