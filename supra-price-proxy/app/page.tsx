import { fetchCatalogGrid, SupraClientError } from "../src/lib/supraClient";
import { normalizePrices, type NormalizedPrice } from "../src/lib/normalizePrices";

// Render per request. A static render would call Supra at build time.
export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

export default async function Page() {
  let rows: NormalizedPrice[] | null = null;
  let errorMessage: string | null = null;

  // Same data path as /api/prices, called directly. A server component
  // fetching its own route would need a base URL that differs in dev and on Vercel.
  try {
    const grid = await fetchCatalogGrid({ page: 1, pageSize: PAGE_SIZE });
    rows = normalizePrices(grid.data.catalog.edges, new Date());
  } catch (error) {
    // Show a generic message only. Error details stay in server logs.
    if (error instanceof SupraClientError) {
      console.error(`supra upstream error kind=${error.kind} status=${error.status ?? "n/a"}`);
    }
    errorMessage = "Price data is unavailable right now.";
  }

  return (
    <main>
      <h1>Supra prices</h1>
      {errorMessage ? <p>{errorMessage}</p> : null}
      {rows ? (
        <table>
          <thead>
            <tr>
              <th>Pair</th>
              <th>Price</th>
              <th>24h volume</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.instrumentId}>
                <td>{row.displayName}</td>
                <td>{row.price}</td>
                <td>{row.volume24h}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </main>
  );
}
