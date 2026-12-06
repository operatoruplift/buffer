import { describe, expect, it } from "vitest";
import fixture from "./fixtures/supraCatalogGridFixture.json";
import { catalogGridResponseSchema } from "../src/lib/schemas";
import { normalizePrices } from "../src/lib/normalizePrices";

describe("normalizePrices", () => {
  const fetchedAt = new Date("2026-12-06T10:00:00.000Z");
  const edges = catalogGridResponseSchema.parse(fixture).data.catalog.edges;

  it("maps each edge to the stable output shape", () => {
    const rows = normalizePrices(edges, fetchedAt);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      instrumentId: "484",
      displayName: "BTC/USDC",
      pairIndex: "45",
      price: "46890.65",
      marketCap: "941288374339",
      volume1h: "0.13242754373376547",
      volume24h: "10.915311464091662",
      volume7d: "-21.8475578975778",
      fetchedAt: "2026-12-06T10:00:00.000Z",
    });
  });

  it("keeps every numeric field as a string, with no float conversion", () => {
    for (const row of normalizePrices(edges, fetchedAt)) {
      for (const key of ["pairIndex", "price", "marketCap", "volume1h", "volume24h", "volume7d"] as const) {
        expect(typeof row[key]).toBe("string");
      }
    }
  });

  it("returns an empty list for an empty catalog", () => {
    expect(normalizePrices([], fetchedAt)).toEqual([]);
  });
});
