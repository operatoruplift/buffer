# supra-price-proxy

A small Next.js (App Router) proxy that reads public Supra price data from Supra's GraphQL endpoint, validates every upstream response with zod, and serves a normalized list through a route handler built for Vercel.

## Endpoint

- `POST https://prod-api.cerberus.supra.com/graphql`
- Headers: `content-type: application/json`. No auth header and no API key.
- Body: `{ operationName, variables, query }`.
- Source: the observed capture in `C:\Users\0\.buzz\docs\research\competitors\supra-graphql-capture-2026-12-06.json` and `supra-data-endpoints.md` in the same folder.
- Introspection is rejected by the endpoint, so the schema here is built from the captured responses and the shipped query text only.

## Operations used

| Operation | Status | Notes |
|---|---|---|
| `GetCatalogGrid` | typed (zod) | Used by `fetchCatalogGrid`. Variables: `input: { doraType "2", instrumentTypeIds "1", providerIds "20", exchangeId null, first = pageSize, page, pageSize }`. Only `page` and `pageSize` are caller-controlled. |
| `GetCatalogCharts` | not yet typed | Input shape is known, but its response was not captured. |
| `GetCatalogTradingPairPrices`, `GetCatalogTradingPairPricesGraph` | not yet typed | Input is `CatalogTradingPairPricesAndGraphInput`, whose fields are not listed in the docs. |
| `PricesDatasheet`, `PricesDatasheetExchange` | not yet typed | Input fields are not listed in the docs. |
| `Query` (filters) | not yet typed | Captured with no variables. Not wired into the proxy. |

## Layout

- `src/lib/supraClient.ts`: `fetchCatalogGrid({ page, pageSize })`. Throws `SupraClientError` with `kind` `network | http | graphql | schema`. Schema errors carry zod issue paths only.
- `src/lib/schemas.ts`: zod schemas and the inferred types.
- `src/lib/normalizePrices.ts`: output shape `{ instrumentId, displayName, pairIndex, price, marketCap, volume1h, volume24h, volume7d, fetchedAt }`. Numbers are kept as strings. `pairIndex` is `String(pairIndex)`. `fetchedAt` is the proxy's receive time in ISO 8601 UTC.
- `src/lib/priceQuery.ts`: validates `page` (int >= 1, default 1) and `pageSize` (int 1..50, default 12).
- `app/api/prices/route.ts`: `GET`. Returns the normalized list with a source note naming the upstream host. Success is sent with `Cache-Control: public, s-maxage=10, stale-while-revalidate=30`. Invalid params return 400. Upstream failure returns 502 with a generic message, and upstream bodies are never echoed.
- `app/page.tsx`: server-rendered table (pair, price, 24h volume). It calls the same data path directly, not over HTTP. It is `force-dynamic`, so builds do not call Supra.
- `public/brand-kit/`: copy of the shared brand kit from `.buzz/brand-kit/`, which the layout links.
- `scripts/smokeGrid.ts`: one manual call to the real endpoint.
- `tests/`: schema, normalization and route-validation tests. The fixture in `tests/fixtures/` was built from the capture's `responsePreview`, which is truncated (see below).

## Run locally

```sh
bun install
bun run dev        # http://localhost:3000 and http://localhost:3000/api/prices?page=1&pageSize=12
bun run test       # vitest run (unit tests, no network)
bun run typecheck  # tsc --noEmit
bun run smoke      # one live call to Supra, for manual checking only
```

The test runner is Vitest, so use `bun run test`. `bun test` is Bun's built-in runner and is not used here.

## Known gaps in the captured data

- The capture stores only a ~1000-character `responsePreview` for each call. Only the first two edges (BTC/USDC, BNB/USDT) are complete, so the fixture contains just those two. `totalCount` and `pageInfo` were not visible, so they are optional in the schema.
- `volume24hHigh`, `volume1hHigh` and `volume7DHigh` are strings `"true"`/`"false"`, not booleans.
- `price.volume24h` and `price.priceChange24h` are `null` in every observed edge.
- `volume7d` can be negative. The schema keeps it as a string.
- The capture's query text includes `__typename` fields. The "Full operation map" in the docs does not. The query used here is the capture's text.

## Before deploying

- [ ] Confirm Supra's terms permit redistributing this data through a public proxy.
- [ ] Confirm Supra's rate limits for this endpoint. The proxy's `s-maxage=10` limits origin hits per CDN cache, not per client IP. Decide whether an upstream rate limit or retry policy is needed.
- [ ] Decide whether `page` should have an upper bound. Right now it has none beyond safe-integer range.
- [ ] Verify `pageSize` above 12 works upstream. The capture only showed 12, and the proxy allows up to 50.
