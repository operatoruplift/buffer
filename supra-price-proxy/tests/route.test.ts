import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "../app/api/prices/route";

// Invalid query params must be rejected before any upstream call.
describe("GET /api/prices query validation", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const invalidQueries = [
    "page=0",
    "page=-1",
    "page=1.5",
    "page=abc",
    "pageSize=0",
    "pageSize=51",
    "pageSize=1e2",
    "pageSize=",
  ];

  for (const query of invalidQueries) {
    it(`returns 400 for ?${query} without calling upstream`, async () => {
      const fetchSpy = vi.fn();
      vi.stubGlobal("fetch", fetchSpy);

      const response = await GET(new Request(`http://localhost/api/prices?${query}`));

      expect(response.status).toBe(400);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(fetchSpy).not.toHaveBeenCalled();
      const body = (await response.json()) as { error: string; invalid: string[] };
      expect(body.error).toBe("invalid query parameters");
      expect(body.invalid.length).toBeGreaterThan(0);
    });
  }
});
