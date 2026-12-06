import { catalogGridResponseSchema, type CatalogGridResponse } from "./schemas";

export const SUPRA_GRAPHQL_HOST = "prod-api.cerberus.supra.com";
export const SUPRA_GRAPHQL_URL = `https://${SUPRA_GRAPHQL_HOST}/graphql`;
export const CATALOG_GRID_OPERATION_NAME = "GetCatalogGrid";

/*
 * Fixed variables observed in the capture. These are not configurable on
 * purpose: the only caller-controlled inputs are page and pageSize.
 */
const FIXED_CATALOG_INPUT = {
  doraType: "2",
  instrumentTypeIds: "1",
  providerIds: "20",
  exchangeId: null,
} as const;

/* Query text copied verbatim from the capture's postData. */
export const CATALOG_GRID_QUERY = `query GetCatalogGrid($input: CatalogInput) {
  catalog(input: $input) {
    edges {
      instrumentId
      providerId
      instrumentTypeId
      displayName
      volume24h
      volume1h
      volume7d
      volume24hHigh
      volume1hHigh
      volume7DHigh
      displayNameForTradingPair
      pairIndex
      description
      title
      price {
        id
        price
        volume24h
        priceChange24h
        __typename
      }
      marketCap
      __typename
    }
    totalCount
    pageInfo {
      endCursor
      hasNextPage
      hasPreviousPage
      startCursor
      currentPage
      totalPages
      __typename
    }
    __typename
  }
}`;

export interface FetchCatalogGridInput {
  /** 1-based page number. */
  page: number;
  /** Page size. Sent as both `first` and `pageSize`, as the capture does. */
  pageSize: number;
}

export type SupraClientErrorKind = "network" | "http" | "graphql" | "schema";

export class SupraClientError extends Error {
  readonly kind: SupraClientErrorKind;
  readonly status: number | undefined;
  /** Zod issue paths only. Never raw payloads or upstream messages. */
  readonly issuePaths: readonly string[];
  readonly graphqlErrorCount: number | undefined;

  constructor(
    kind: SupraClientErrorKind,
    message: string,
    details: {
      status?: number;
      issuePaths?: readonly string[];
      graphqlErrorCount?: number;
    } = {},
  ) {
    super(message);
    this.name = "SupraClientError";
    this.kind = kind;
    this.status = details.status;
    this.issuePaths = details.issuePaths ?? [];
    this.graphqlErrorCount = details.graphqlErrorCount;
  }
}

const REQUEST_TIMEOUT_MS = 8_000;

/**
 * POSTs the GetCatalogGrid operation and returns the zod-validated response.
 *
 * Throws SupraClientError with kind:
 * - "network": fetch failed or timed out
 * - "http": upstream answered with a non-200 status
 * - "graphql": 200 response that carries a GraphQL `errors` array
 * - "schema": body is not JSON or does not match catalogGridResponseSchema
 */
export async function fetchCatalogGrid(
  input: FetchCatalogGridInput,
): Promise<CatalogGridResponse> {
  const body = {
    operationName: CATALOG_GRID_OPERATION_NAME,
    variables: {
      input: {
        ...FIXED_CATALOG_INPUT,
        first: input.pageSize,
        page: input.page,
        pageSize: input.pageSize,
      },
    },
    query: CATALOG_GRID_QUERY,
  };

  let response: Response;
  try {
    response = await fetch(SUPRA_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new SupraClientError("network", "Supra request failed or timed out");
  }

  if (response.status !== 200) {
    throw new SupraClientError(
      "http",
      `Supra responded with HTTP ${response.status}`,
      { status: response.status },
    );
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new SupraClientError("schema", "Supra response body was not valid JSON");
  }

  if (isRecord(json) && Array.isArray(json.errors) && json.errors.length > 0) {
    throw new SupraClientError("graphql", "Supra returned GraphQL errors", {
      status: response.status,
      graphqlErrorCount: json.errors.length,
    });
  }

  const parsed = catalogGridResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new SupraClientError(
      "schema",
      "Supra response did not match the expected schema",
      {
        status: response.status,
        issuePaths: parsed.error.issues.map((issue) =>
          issue.path.map(String).join(".") || "(root)",
        ),
      },
    );
  }

  return parsed.data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
