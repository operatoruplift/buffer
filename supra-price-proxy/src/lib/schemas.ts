import { z } from "zod";

/*
 * Zod schemas for the Supra GraphQL `GetCatalogGrid` response.
 *
 * Source of field names and value types: the observed capture
 * (supra-graphql-capture-2026-12-06.json, responsePreview) and the query text
 * in the same folder's supra-data-endpoints.md. Only fields seen in the
 * capture are required. Fields the query selects but the capture did not show
 * (totalCount, pageInfo) are optional.
 *
 * Value types as observed:
 * - ids and numeric-looking values are JSON strings ("484", "46890.65")
 * - volume*High flags are the strings "true" / "false", not booleans
 * - pairIndex is a JSON number
 * - price.volume24h and price.priceChange24h are null in every observed edge
 */

const flagString = z.enum(["true", "false"]);

export const catalogPriceSchema = z.object({
  id: z.string(),
  price: z.string(),
  volume24h: z.string().nullable(),
  priceChange24h: z.string().nullable(),
  __typename: z.string().optional(),
});

export const catalogEdgeSchema = z.object({
  instrumentId: z.string(),
  providerId: z.string(),
  instrumentTypeId: z.string(),
  displayName: z.string(),
  displayNameForTradingPair: z.string(),
  pairIndex: z.number().int(),
  description: z.string(),
  title: z.string(),
  volume1h: z.string(),
  volume24h: z.string(),
  volume7d: z.string(),
  volume1hHigh: flagString,
  volume24hHigh: flagString,
  volume7DHigh: flagString,
  marketCap: z.string(),
  price: catalogPriceSchema,
  __typename: z.string().optional(),
});

export const catalogPageInfoSchema = z.object({
  endCursor: z.string().nullable().optional(),
  startCursor: z.string().nullable().optional(),
  hasNextPage: z.boolean().optional(),
  hasPreviousPage: z.boolean().optional(),
  currentPage: z.number().int().optional(),
  totalPages: z.number().int().optional(),
});

export const catalogGridResponseSchema = z.object({
  data: z.object({
    catalog: z.object({
      edges: z.array(catalogEdgeSchema),
      totalCount: z.number().int().optional(),
      pageInfo: catalogPageInfoSchema.optional(),
    }),
  }),
});

export type CatalogPrice = z.infer<typeof catalogPriceSchema>;
export type CatalogEdge = z.infer<typeof catalogEdgeSchema>;
export type CatalogPageInfo = z.infer<typeof catalogPageInfoSchema>;
export type CatalogGridResponse = z.infer<typeof catalogGridResponseSchema>;
