import { fetchCatalogGrid, SUPRA_GRAPHQL_HOST, SupraClientError } from "../../../src/lib/supraClient";
import { normalizePrices } from "../../../src/lib/normalizePrices";
import { parsePricesQuery } from "../../../src/lib/priceQuery";

const SUCCESS_CACHE_CONTROL = "public, s-maxage=10, stale-while-revalidate=30";

export async function GET(request: Request): Promise<Response> {
  const parsed = parsePricesQuery(new URL(request.url).searchParams);
  if (!parsed.ok) {
    return jsonResponse(
      { error: "invalid query parameters", invalid: parsed.issuePaths },
      400,
      "no-store",
    );
  }

  const { page, pageSize } = parsed.query;

  try {
    const grid = await fetchCatalogGrid({ page, pageSize });
    const prices = normalizePrices(grid.data.catalog.edges, new Date());
    return jsonResponse(
      {
        source: {
          upstream: SUPRA_GRAPHQL_HOST,
          operation: "GetCatalogGrid",
          note: `Prices relayed from Supra's public GraphQL endpoint (${SUPRA_GRAPHQL_HOST}).`,
        },
        page,
        pageSize,
        count: prices.length,
        prices,
      },
      200,
      SUCCESS_CACHE_CONTROL,
    );
  } catch (error) {
    // Log the category only. Upstream bodies and messages are never returned.
    if (error instanceof SupraClientError) {
      console.error(`supra upstream error kind=${error.kind} status=${error.status ?? "n/a"}`);
    } else {
      console.error("supra upstream error kind=unknown");
    }
    return jsonResponse({ error: "upstream price data unavailable" }, 502, "no-store");
  }
}

function jsonResponse(body: unknown, status: number, cacheControl: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": cacheControl,
    },
  });
}
