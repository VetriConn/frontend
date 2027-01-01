/**
 * Page numbers on the public lists: jobs, events and news.
 *
 * All three are server-rendered and paged by a `page` query parameter, so the
 * number arrives from a URL and can be anything: a typo, a bookmark from last
 * month, a search result that outlived the listings it pointed at. The two
 * functions here are what each list does about that, written once so the
 * three cannot drift into three different answers.
 */

/**
 * The `page` query parameter as a whole page number, never below 1.
 *
 * Anything that is not a positive whole number reads as page 1 rather than
 * being sent on: "abc", "0", "-3", "2.5" and "Infinity" would each come back
 * from the API as a 400, which a list page can only show as "could not load"
 * for what is really a mistyped link.
 */
export function parsePageParam(value?: string): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

/**
 * The page a reader should be sent to when they asked for one past the end,
 * or null when what they asked for can be shown as it is.
 *
 * A list with results in it has a last page, and a request beyond it used to
 * render the empty-state copy under a count that said otherwise: "27
 * opportunities available", "No jobs available right now", "Page 99 of 2".
 * Sending the reader to the last page gives them listings and a pager, and
 * stops a crawler from keeping an empty page it was once told about.
 *
 * null for a list with nothing in it, whatever page was asked for. Zero
 * results is a real answer and each list has its own words for it; there is
 * no fuller page to send anybody to.
 */
export function lastPageWhenPastEnd(
  page: number,
  totalItems: number,
  totalPages: number,
): number | null {
  if (totalItems <= 0) return null;
  const lastPage = Math.max(1, totalPages);
  return page > lastPage ? lastPage : null;
}
