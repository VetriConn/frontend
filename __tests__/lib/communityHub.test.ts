/**
 * The community hub's two live facts, and the ways they must not hurt.
 *
 * The hub is prerendered, so these calls run inside the build. With no API
 * host both could only fail, so the first thing tested is that no host means
 * no calls at all.
 *
 * The deadline is tested as a deadline: that it is eight seconds, and that
 * each call is handed the very signal that carries it. What this file cannot
 * show is the part that matters most, that Next honours that signal, because
 * Next removes it when refreshing a stale cache entry. That is why the loader
 * runs inside unstable_cache, which is mocked away here, and it is proven
 * where it can be: by building twice against an API that never answers.
 *
 * The rest is about the cards being complete without a fact. One list
 * failing must not take the other's fact with it, an empty list is an absent
 * fact rather than an error, and a cache that throws costs the page nothing.
 */
import { loadHubFacts } from "@/lib/community-hub";

const getEvents = jest.fn();
const getNews = jest.fn();

jest.mock("@/lib/api/events", () => ({
  getEvents: (...args: unknown[]) => getEvents(...args),
}));
jest.mock("@/lib/api/news", () => ({
  getNews: (...args: unknown[]) => getNews(...args),
}));
/*
  The host, as a value each test can change. A getter, because the loader
  reads the binding when it is called, and the no-host case has to be a host
  that really is undefined: handing `undefined` to a defaulted parameter would
  have quietly restored the default and tested nothing, which is what the
  first version of this test did.
*/
const mockClient: { host: string | undefined } = { host: "http://api.test" };
jest.mock("@/lib/api/client", () => ({
  get API_BASE_URL() {
    return mockClient.host;
  },
}));

/*
  unstable_cache needs a Next request scope and throws without one. Passing
  the function straight through leaves everything this file tests in place;
  `mockCache.fail` makes the cached function throw, for the one test about
  the cache itself going wrong.
*/
const mockCache = { fail: false };
jest.mock("next/cache", () => ({
  unstable_cache:
    <T,>(fn: () => Promise<T>) =>
    () => {
      if (mockCache.fail) throw new Error("incrementalCache missing");
      return fn();
    },
}));

const event = { _id: "event-1", title: "Career fair for veterans" };
const headline = { _id: "news-1", title: "Minister announces supports" };

beforeEach(() => {
  mockCache.fail = false;
  mockClient.host = "http://api.test";
  getEvents.mockReset();
  getNews.mockReset();
  getEvents.mockResolvedValue({ events: [event] });
  getNews.mockResolvedValue({ news: [headline] });
});

describe("loadHubFacts", () => {
  it("makes no call at all when there is no API host", async () => {
    mockClient.host = undefined;

    await expect(loadHubFacts()).resolves.toEqual({});
    expect(getEvents).not.toHaveBeenCalled();
    expect(getNews).not.toHaveBeenCalled();
  });

  it("asks each list for exactly one item, with an eight second deadline of its own", async () => {
    const timeout = jest.spyOn(AbortSignal, "timeout");

    await loadHubFacts();

    // Two deadlines, not one shared: a signal that has fired stays fired, so
    // sharing it would let a slow events list cancel a healthy news list.
    expect(timeout).toHaveBeenCalledTimes(2);
    expect(timeout).toHaveBeenNthCalledWith(1, 8000);
    expect(timeout).toHaveBeenNthCalledWith(2, 8000);
    const [eventsSignal, newsSignal] = timeout.mock.results.map(
      (result) => result.value as AbortSignal,
    );
    expect(eventsSignal).not.toBe(newsSignal);
    expect(getEvents).toHaveBeenCalledWith({ limit: 1 }, eventsSignal);
    expect(getNews).toHaveBeenCalledWith({ limit: 1 }, newsSignal);

    timeout.mockRestore();
  });

  it("costs the page nothing when the cache itself throws", async () => {
    mockCache.fail = true;

    await expect(loadHubFacts()).resolves.toEqual({});
  });

  it("returns the next event and the latest headline", async () => {
    await expect(loadHubFacts()).resolves.toEqual({
      nextEvent: event,
      latestHeadline: headline,
    });
  });

  it("keeps the headline when the events list fails", async () => {
    getEvents.mockRejectedValue(new Error("Network error"));

    await expect(loadHubFacts()).resolves.toEqual({
      nextEvent: undefined,
      latestHeadline: headline,
    });
  });

  it("keeps the event when the news list fails", async () => {
    getNews.mockRejectedValue(new Error("HTTP 500"));

    await expect(loadHubFacts()).resolves.toEqual({
      nextEvent: event,
      latestHeadline: undefined,
    });
  });

  it("treats an empty list as no fact rather than as a failure", async () => {
    getEvents.mockResolvedValue({ events: [] });
    getNews.mockResolvedValue({ news: [] });

    await expect(loadHubFacts()).resolves.toEqual({
      nextEvent: undefined,
      latestHeadline: undefined,
    });
  });
});
