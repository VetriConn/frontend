/**
 * Page numbers on the public lists.
 *
 * The number comes from a URL, so it is whatever somebody typed, bookmarked
 * or was handed by a search engine. Two failures are guarded here. A value
 * that is not a page number used to go to the API as it stood and come back
 * a 400, shown as "could not load". And a number past the end rendered the
 * empty-state copy under a count that said otherwise: "27 opportunities
 * available", "No jobs available right now", "Page 99 of 2".
 */
import { lastPageWhenPastEnd, parsePageParam } from "@/lib/list-pagination";

describe("parsePageParam", () => {
  it("reads a whole page number", () => {
    expect(parsePageParam("1")).toBe(1);
    expect(parsePageParam("7")).toBe(7);
    expect(parsePageParam("99")).toBe(99);
  });

  it("reads a missing or empty value as the first page", () => {
    expect(parsePageParam(undefined)).toBe(1);
    expect(parsePageParam("")).toBe(1);
  });

  it.each(["0", "-1", "abc", "2.5", "Infinity", "NaN", "1e400", "3 apples"])(
    "reads %p as the first page rather than sending it to the API",
    (value) => {
      expect(parsePageParam(value)).toBe(1);
    },
  );
});

describe("lastPageWhenPastEnd", () => {
  it("leaves a page that is in range alone", () => {
    expect(lastPageWhenPastEnd(1, 27, 2)).toBeNull();
    expect(lastPageWhenPastEnd(2, 27, 2)).toBeNull();
  });

  it("names the last page when the request is past it", () => {
    expect(lastPageWhenPastEnd(99, 27, 2)).toBe(2);
    expect(lastPageWhenPastEnd(3, 27, 2)).toBe(2);
  });

  it("names the first page when everything fits on one", () => {
    // Five events at twelve to the page: the API reports one page, and a
    // request for page 99 had no pager to get back by.
    expect(lastPageWhenPastEnd(99, 5, 1)).toBe(1);
  });

  it("leaves a genuinely empty list alone, whatever page was asked for", () => {
    // Zero results has its own words on each list. There is no fuller page
    // to send anybody to, and redirecting would loop.
    expect(lastPageWhenPastEnd(1, 0, 0)).toBeNull();
    expect(lastPageWhenPastEnd(99, 0, 0)).toBeNull();
    expect(lastPageWhenPastEnd(99, 0, 1)).toBeNull();
  });

  it("never names a page below the first", () => {
    // A count with no page total beside it still has a first page.
    expect(lastPageWhenPastEnd(4, 3, 0)).toBe(1);
  });

  it("does not send the last page anywhere, so a redirect cannot loop", () => {
    const lastPage = lastPageWhenPastEnd(99, 65, 6);
    expect(lastPage).toBe(6);
    expect(lastPageWhenPastEnd(6, 65, 6)).toBeNull();
  });
});
