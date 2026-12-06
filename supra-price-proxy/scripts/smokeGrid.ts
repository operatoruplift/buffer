// One manual call to the real Supra endpoint. Run with: bun run smoke
// Makes exactly one POST. It does not loop and needs no API key.
import { fetchCatalogGrid, SupraClientError } from "../src/lib/supraClient";
import { normalizePrices } from "../src/lib/normalizePrices";

try {
  const grid = await fetchCatalogGrid({ page: 1, pageSize: 12 });
  const rows = normalizePrices(grid.data.catalog.edges, new Date());
  // fetchCatalogGrid throws on any non-200, so reaching this line means HTTP 200.
  console.log(`HTTP 200 (validated). rows=${rows.length}`);
  for (const row of rows) {
    console.log(`${row.displayName}\t${row.price}\t${row.volume24h}`);
  }
} catch (error) {
  if (error instanceof SupraClientError) {
    console.error(
      `smoke failed kind=${error.kind} status=${error.status ?? "n/a"} issuePaths=${error.issuePaths.join(",")}`,
    );
  } else {
    console.error("smoke failed kind=unknown");
  }
  process.exitCode = 1;
}
