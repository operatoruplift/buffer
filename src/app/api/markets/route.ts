import sample from '@/lib/sample-prices.json';

export const dynamic = 'force-dynamic';

type Row = { id: string; name: string; price: string; volume24h: string | null; marketCap: string | null };

function listedStat(value: string | null | undefined) {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === '—' || trimmed === '-' || trimmed === '–' || trimmed.toLowerCase() === 'null') return null;
  return trimmed;
}

/**
 * Market prices for the landing view.
 *
 * When SUPRA_PRICE_PROXY_URL points at the Supra price proxy, its on-chain
 * prices are relayed. Otherwise the captured sample is returned, labelled as
 * such so the UI never presents stale numbers as live.
 */
export async function GET() {
  const proxy = process.env.SUPRA_PRICE_PROXY_URL?.trim().replace(/\/+$/, '');
  if (proxy) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(`${proxy}/api/prices?pageSize=50`, { signal: controller.signal, cache: 'no-store' });
      if (response.ok) {
        const body = await response.json() as { prices?: { instrumentId: string; displayName: string; price: string; marketCap: string; volume24h: string }[] };
        if (body.prices?.length) {
          return Response.json({
            source: 'supra',
            fetchedAt: new Date().toISOString(),
            rows: body.prices.map((item): Row => ({ id: item.instrumentId, name: item.displayName, price: item.price, volume24h: listedStat(item.volume24h), marketCap: listedStat(item.marketCap) })),
          });
        }
      }
    } catch {
      // The proxy is down; fall through to the captured sample.
    } finally {
      clearTimeout(timer);
    }
  }
  const rows = Object.entries(sample.prices as Record<string, string>)
    .map(([id, price]): Row => ({ id, name: id, price, volume24h: null, marketCap: null }));
  return Response.json({ source: 'sample', capturedAt: sample.capturedAt, rows });
}
