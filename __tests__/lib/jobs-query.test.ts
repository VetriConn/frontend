/**
 * The jobs list query string.
 *
 * Paid and unpaid roles share one board and are told apart by the volunteer
 * flag, which the backend takes as the string "true" or "false" and not as a
 * boolean. A flag that is dropped, or sent in the wrong shape, does not fail:
 * it quietly returns everything, which looks like a working filter that
 * filters nothing. These pin the wire format.
 */

import { getJobs } from "@/lib/api/jobs";

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    statusText: "OK",
    headers: {
      get: (name: string) =>
        name.toLowerCase() === "content-type" ? "application/json" : null,
    },
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

describe("getJobs query string", () => {
  const originalFetch = global.fetch;
  let mockFetch: jest.Mock;

  beforeEach(() => {
    mockFetch = jest
      .fn()
      .mockResolvedValue(
        jsonResponse({ success: true, message: "ok", data: [] }),
      );
    global.fetch = mockFetch as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  const requestedUrl = (): string => String(mockFetch.mock.calls[0][0]);

  it("asks for unpaid roles only with volunteer=true", async () => {
    await getJobs({ volunteer: "true" });
    expect(requestedUrl()).toContain("volunteer=true");
  });

  it("leaves unpaid roles out with volunteer=false", async () => {
    await getJobs({ volunteer: "false" });
    expect(requestedUrl()).toContain("volunteer=false");
  });

  it("omits the flag when no pay filter is chosen, so both kinds come back", async () => {
    await getJobs({});
    expect(requestedUrl()).not.toContain("volunteer");
  });

  it("carries the search term and the pay filter together", async () => {
    await getJobs({ search: "chef", volunteer: "true" });
    expect(requestedUrl()).toContain("search=chef");
    expect(requestedUrl()).toContain("volunteer=true");
  });
});
