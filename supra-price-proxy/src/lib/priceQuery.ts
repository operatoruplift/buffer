import { z } from "zod";

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

/*
 * Query params are strings. Only plain digit strings are accepted, so values
 * like "1.5", "-1", "1e2" or " 2" are rejected rather than coerced.
 */
const wholeNumberParam = (min: number, max: number, fallback: number) =>
  z
    .string()
    .regex(/^\d+$/, "must be a whole number")
    .transform((value) => Number(value))
    .pipe(z.number().int().min(min).max(max))
    .optional()
    .default(fallback);

export const pricesQuerySchema = z.object({
  page: wholeNumberParam(1, Number.MAX_SAFE_INTEGER, DEFAULT_PAGE),
  pageSize: wholeNumberParam(1, MAX_PAGE_SIZE, DEFAULT_PAGE_SIZE),
});

export type PricesQuery = z.infer<typeof pricesQuerySchema>;

export type ParsePricesQueryResult =
  | { ok: true; query: PricesQuery }
  | { ok: false; issuePaths: string[] };

/** Validates page and pageSize from a URLSearchParams. Unknown params are ignored. */
export function parsePricesQuery(
  searchParams: URLSearchParams,
): ParsePricesQueryResult {
  const parsed = pricesQuerySchema.safeParse({
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  });
  if (parsed.success) {
    return { ok: true, query: parsed.data };
  }
  return {
    ok: false,
    issuePaths: parsed.error.issues.map((issue) => issue.path.map(String).join(".")),
  };
}
