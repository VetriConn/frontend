/**
 * The abort signal on the two public list calls actually reaches fetch.
 *
 * getEvents and getNews each take an optional AbortSignal, and passing it on
 * is the only thing the parameter does: one line apiece. The community hub's
 * deadline rides on those two lines, and its own tests mock both functions,
 * so without this file deleting either line would leave every test green.
 */
import { getEvents } from "@/lib/api/events";
import { getNews } from "@/lib/api/news";

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    statusText: "OK",
    headers: { get: () => "application/json" },
    json: async () => ({ success: true, message: "ok", data: [] }),
  });
  global.fetch = fetchMock as unknown as typeof fetch;
});

/** The init object the call under test handed to fetch. */
const initOf = (call: number): RequestInit =>
  fetchMock.mock.calls[call][1] as RequestInit;

describe.each([
  ["getEvents", getEvents, "/api/v1/events?"],
  ["getNews", getNews, "/api/v1/news?"],
] as const)("%s", (_name, list, path) => {
  it("hands fetch the very signal it was given", async () => {
    const signal = new AbortController().signal;

    await list({ limit: 1 }, signal);

    expect(String(fetchMock.mock.calls[0][0])).toContain(path);
    expect(initOf(0).signal).toBe(signal);
  });

  it("sends no signal when none was given, as every existing caller does", async () => {
    await list({ limit: 1 });

    expect(initOf(0).signal).toBeUndefined();
  });

  it("rejects when the signal aborts, so a caller's allSettled sees a failure", async () => {
    fetchMock.mockRejectedValue(
      new DOMException("The operation timed out.", "TimeoutError"),
    );

    await expect(
      list({ limit: 1 }, new AbortController().signal),
    ).rejects.toBeDefined();
  });
});
