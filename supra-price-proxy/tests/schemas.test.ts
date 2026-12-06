import { describe, expect, it } from "vitest";
import fixture from "./fixtures/supraCatalogGridFixture.json";
import { catalogGridResponseSchema } from "../src/lib/schemas";

describe("catalogGridResponseSchema", () => {
  it("accepts the captured GetCatalogGrid response", () => {
    const parsed = catalogGridResponseSchema.parse(fixture);
    expect(parsed.data.catalog.edges).toHaveLength(2);
    const [btc] = parsed.data.catalog.edges;
    expect(btc?.displayName).toBe("BTC/USDC");
    expect(btc?.price.price).toBe("46890.65");
    expect(btc?.volume7DHigh).toBe("false");
    expect(btc?.price.volume24h).toBeNull();
  });

  it("rejects a numeric value where the capture has a string", () => {
    const broken = structuredClone(fixture);
    // marketCap is a string upstream. A number must fail validation.
    (broken.data.catalog.edges[0] as Record<string, unknown>).marketCap = 941288374339;
    const result = catalogGridResponseSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path.join("."))).toContain(
        "data.catalog.edges.0.marketCap",
      );
    }
  });

  it("rejects a missing required field", () => {
    const broken = structuredClone(fixture);
    delete (broken.data.catalog.edges[1] as Record<string, unknown>).displayName;
    const result = catalogGridResponseSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path.join("."))).toContain(
        "data.catalog.edges.1.displayName",
      );
    }
  });
});
