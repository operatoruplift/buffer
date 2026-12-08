import type { CatalogEdge } from "./schemas";

/**
 * Stable output shape returned by the /api/prices route.
 *
 * Conversion rules (documented, applied to every field):
 * - All numeric-looking values stay as the decimal strings Supra sent. They
 *   are never parsed into JS numbers, so no float rounding is introduced.
 * - pairIndex is a JSON number upstream. It is emitted as its decimal string
 *   (String(pairIndex)) so every numeric field has the same type.
 * - price is the edge's price.price string. The price id and 24h fields
 *   under `price` are not part of the output.
 * - fetchedAt is the time the proxy received the upstream response, as an ISO
 *   8601 UTC string. It is not an upstream timestamp.
 */
export interface NormalizedPrice {
  instrumentId: string;
  displayName: string;
  pairIndex: string;
  price: string;
  marketCap: string;
  volume1h: string;
  volume24h: string;
  volume7d: string;
  fetchedAt: string;
}

export function normalizePrices(
  edges: readonly CatalogEdge[],
  fetchedAt: Date,
): NormalizedPrice[] {
  const fetchedAtIso = fetchedAt.toISOString();
  return edges.map((edge) => ({
    instrumentId: edge.instrumentId,
    displayName: edge.displayName,
    pairIndex: String(edge.pairIndex),
    price: edge.price.price,
    marketCap: edge.marketCap,
    volume1h: edge.volume1h,
    volume24h: edge.volume24h,
    volume7d: edge.volume7d,
    fetchedAt: fetchedAtIso,
  }));
}
