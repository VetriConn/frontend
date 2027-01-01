import { isApiStatus } from "@/lib/api/client";

/**
 * What asking the API for one public listing, a job or an event, came to on
 * the server.
 *
 * "missing" is the API answering that the id names nothing a visitor may
 * see. "unavailable" is every other failure: the API was down or busy, it
 * limited the server's own requests, or the request never arrived. The two
 * used to be one answer, null, and a detail page has to tell them apart. A
 * listing that is not there is kept out of search indexes by the page's
 * metadata. A listing the server could not ask about is very likely still
 * there, and the same directive on it tells a crawler to drop a live page
 * because of an outage that lasted a minute.
 */
export type ListingLookup<T> =
  | { state: "found"; value: T }
  | { state: "missing" }
  | { state: "unavailable" };

/**
 * Run a detail page's server fetch and say which of the three it was.
 *
 * Missing is 404, and also 400: the events route checks the form of the id
 * before it looks anything up and answers a malformed one with 400, while
 * the jobs route answers 404 for any id it does not know. A rate limit
 * (429), a server fault and a network failure are unavailable.
 */
export async function lookUpListing<T>(
  load: () => Promise<T>,
): Promise<ListingLookup<T>> {
  try {
    return { state: "found", value: await load() };
  } catch (error) {
    return isApiStatus(error, 404) || isApiStatus(error, 400)
      ? { state: "missing" }
      : { state: "unavailable" };
  }
}
