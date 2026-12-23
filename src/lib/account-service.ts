/**
 * The first production Supabase project stopped on 11 November 2026 and its
 * address no longer resolves. A deployment that still names it runs without
 * accounts: nothing tries to reach it, and every screen says accounts are
 * switched off instead of failing at sign-in.
 *
 * To bring accounts back, point NEXT_PUBLIC_SUPABASE_URL at a working project
 * and redeploy. No code change is needed.
 */
const RETIRED_HOSTS: readonly string[] = ['vhbngdatlowfnwaymvuq.supabase.co'];

/** The account service's address, or an empty string when this deployment has no accounts. */
export function accountServiceUrl(): string {
  const value = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
  try { return RETIRED_HOSTS.includes(new URL(value).hostname) ? '' : value; }
  catch { return value; }
}

/** False when no account service is configured, or the configured one no longer exists. */
export function accountsConfigured(): boolean {
  return Boolean(accountServiceUrl() && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}
