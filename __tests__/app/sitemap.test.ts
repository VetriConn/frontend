/**
 * app/sitemap.ts: what it asks the network for, and what it does when the
 * network lets it down.
 *
 * The sitemap is the one route a slow API can take a whole deployment down
 * through: it is generated at build time, Next gives it sixty seconds, and a
 * request with nothing bounding it will happily take longer. Twice now it has
 * been "protected" by something that did not hold. First by a try/catch that
 * relied on a thrown TypeError, then by an AbortSignal handed to a fetch that
 * Next's data cache was looking after, which Next removes when the entry is
 * stale. These tests pin the shape that does hold.
 *
 * unstable_cache is replaced by a pass-through: the real one needs Next's
 * request store, and what matters here is what the cached function does.
 * That the signal survives inside the real one was proved with two real
 * builds, and is recorded in the file's own comment.
 */
import type { MetadataRoute } from "next";

jest.mock("next/cache", () => ({
  unstable_cache: (fn: unknown) => fn,
}));

const HOST = "https://api.example.test";

interface Call {
  url: string;
  init: RequestInit & { next?: unknown };
}

let calls: Call[];

function respond(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

function mockFetch(handler: (url: string) => Response | Promise<Response>) {
  calls = [];
  global.fetch = jest.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init: init ?? {} });
      return handler(url);
    },
  ) as typeof fetch;
}

/** The module reads the API host when it loads, so each test loads it fresh. */
async function loadSitemap(
  host: string | undefined,
): Promise<MetadataRoute.Sitemap> {
  jest.resetModules();
  if (host === undefined) delete process.env.NEXT_PUBLIC_BACKEND_URL_PROD;
  else process.env.NEXT_PUBLIC_BACKEND_URL_PROD = host;
  delete process.env.NEXT_PUBLIC_NODE_ENV;
  const { default: sitemap } = await import("@/app/sitemap");
  return sitemap();
}

const page = (data: unknown[], totalPages = 1) => ({
  success: true,
  data,
  pagination: { totalPages },
});

const urls = (entries: MetadataRoute.Sitemap) =>
  entries.map((entry) => entry.url);

afterEach(() => {
  delete process.env.NEXT_PUBLIC_BACKEND_URL_PROD;
});

describe("sitemap", () => {
  it("asks the network for nothing when there is no API host", async () => {
    mockFetch(() => respond(page([])));
    const entries = await loadSitemap(undefined);

    expect(calls).toEqual([]);
    // The static pages are still there, in both locales.
    expect(urls(entries)).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/\/en\/events$/),
        expect.stringMatching(/\/fr\/events$/),
      ]),
    );
  });

  it("lists every job and every event under both locales", async () => {
    mockFetch((url) =>
      url.includes("/jobs")
        ? respond(
            page([
              { _id: "j1", id: "j1", createdAt: "2027-01-02T00:00:00.000Z" },
            ]),
          )
        : respond(page([{ _id: "e1", updatedAt: "2027-01-03T00:00:00.000Z" }])),
    );
    const all = urls(await loadSitemap(HOST));

    for (const path of [
      "/en/jobs/j1",
      "/fr/jobs/j1",
      "/en/events/e1",
      "/fr/events/e1",
    ]) {
      expect(all).toEqual(
        expect.arrayContaining([expect.stringMatching(new RegExp(`${path}$`))]),
      );
    }
  });

  it("asks for past events too, since a finished event keeps its page", async () => {
    mockFetch(() => respond(page([])));
    await loadSitemap(HOST);
    expect(calls.find((call) => call.url.includes("/events"))?.url).toContain(
      "when=all",
    );
  });

  it("bounds every request with a signal, and leaves Next's data cache out of it", async () => {
    mockFetch(() => respond(page([])));
    await loadSitemap(HOST);

    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) {
      expect(call.init.signal).toBeInstanceOf(AbortSignal);
      // The trap. A fetch carrying next.revalidate is kept by Next's data
      // cache, and Next strips the signal when it refreshes a stale entry,
      // so the timeout above would hold on a cold cache and nowhere else.
      // The sweeps are cached one level up, by unstable_cache, instead.
      expect(call.init).not.toHaveProperty("next");
      expect(call.init).not.toHaveProperty("cache");
    }
  });

  it("still sweeps events after the jobs sweep fails", async () => {
    // The first hang this file ever had: one sweep threw and the next never
    // settled. Each sweep has to stand or fall by itself.
    mockFetch((url) => {
      if (url.includes("/jobs"))
        throw new DOMException("timed out", "TimeoutError");
      return respond(page([{ _id: "e1" }]));
    });
    const all = urls(await loadSitemap(HOST));

    expect(calls.some((call) => call.url.includes("/events"))).toBe(true);
    expect(all.some((url) => url.endsWith("/en/events/e1"))).toBe(true);
    expect(all.some((url) => url.includes("/jobs/"))).toBe(false);
  });

  it("falls back to the static pages when the API answers with an error", async () => {
    mockFetch(() => respond({ success: false }, 503));
    const all = urls(await loadSitemap(HOST));

    expect(all.some((url) => /\/(jobs|events)\/[^/]+$/.test(url))).toBe(false);
    expect(all.some((url) => url.endsWith("/en/jobs"))).toBe(true);
  });

  it("walks the pages the API says exist, and no further", async () => {
    mockFetch((url) => {
      if (!url.includes("/jobs")) return respond(page([]));
      const current = Number(new URL(url).searchParams.get("page"));
      return respond(page([{ _id: `j${current}`, id: `j${current}` }], 2));
    });
    const all = urls(await loadSitemap(HOST));

    expect(
      calls
        .filter((call) => call.url.includes("/jobs"))
        .map((call) => call.url),
    ).toEqual([
      expect.stringContaining("page=1"),
      expect.stringContaining("page=2"),
    ]);
    expect(all.some((url) => url.endsWith("/en/jobs/j2"))).toBe(true);
  });

  it("keeps the pages it already has when a later page fails", async () => {
    mockFetch((url) => {
      if (!url.includes("/jobs")) return respond(page([]));
      const current = Number(new URL(url).searchParams.get("page"));
      if (current === 2) return respond({}, 500);
      return respond(page([{ _id: "j1", id: "j1" }], 3));
    });
    const all = urls(await loadSitemap(HOST));

    expect(all.some((url) => url.endsWith("/en/jobs/j1"))).toBe(true);
    expect(calls.filter((call) => call.url.includes("/jobs"))).toHaveLength(2);
  });
});
