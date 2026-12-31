/**
 * The one live fact each community card carries.
 *
 * The hub at /community is a page of two links, and for a while that was all
 * it was: each card described its destination in a sentence the destination
 * then said again. What it could say that neither list says on its own is
 * what is at the top of each of them right now, which is what this loads:
 * the next event, and the latest headline.
 *
 * Everything here is optional by construction. The cards are complete
 * without a fact, so nothing in this file is allowed to cost the page
 * anything: not a failed build, not a slow one, not an error boundary.
 */

import { unstable_cache } from "next/cache";
import { API_BASE_URL } from "@/lib/api/client";
import { getEvents } from "@/lib/api/events";
import { getNews } from "@/lib/api/news";
import type { EventRecord } from "@/types/event";
import type { NewsItem } from "@/types/news";

export interface HubFacts {
  /** The soonest event that has not finished. Absent when there is none. */
  nextEvent?: EventRecord;
  /** The newest visible headline. Absent when there is none. */
  latestHeadline?: NewsItem;
}

/**
 * How long either call may take.
 *
 * The hub is prerendered, so these run during the build as well as on
 * regeneration, and Next gives a route sixty seconds there.
 */
const FETCH_TIMEOUT_MS = 8000;

/**
 * How long a loaded pair of facts is reused, in seconds.
 *
 * The news feeds are fetched every three hours and events are written by
 * hand, so five minutes is fresher than either changes. It is also how long
 * an empty answer is kept after a list failed or timed out, which is the
 * price of the cache below and is paid in one missing line.
 */
const FACTS_REVALIDATE_SECONDS = 300;

/**
 * Both calls, each bounded and each settled by itself.
 *
 * allSettled, not all: the two lists fail independently, and a card whose
 * list answered should not lose its fact because the other one did not.
 */
async function fetchHubFacts(): Promise<HubFacts> {
  const [events, news] = await Promise.allSettled([
    // The default `when` is "upcoming", soonest first, so the first of one is
    // the next event, an event in progress included.
    getEvents({ limit: 1 }, AbortSignal.timeout(FETCH_TIMEOUT_MS)),
    getNews({ limit: 1 }, AbortSignal.timeout(FETCH_TIMEOUT_MS)),
  ]);

  return {
    nextEvent:
      events.status === "fulfilled" ? events.value.events[0] : undefined,
    latestHeadline:
      news.status === "fulfilled" ? news.value.news[0] : undefined,
  };
}

/*
 * The pair is cached as one value, here, and that is what makes the timeout
 * above real. It is not a performance choice.
 *
 * Called directly from the page, the two fetches would be cached by Next's
 * data cache on their own `next.revalidate`. That works until an entry goes
 * stale: when Next refreshes a stale entry during a static render it removes
 * the caller's AbortSignal (patch-fetch.js, "don't pass through signal when
 * revalidating"), so the call is bounded by nothing but the HTTP client's own
 * five minutes. A build restores the cache of the build before it, so that is
 * nearly every production build after the first. Measured, not supposed: with
 * a warm cache and an API that accepted the connection and never answered,
 * the build failed /community twice with "took more than 60 seconds".
 *
 * Inside unstable_cache Next treats a fetch as uncached. With no entry there
 * is nothing to go stale, the signal is passed through, and both calls stop
 * at eight seconds whatever the cache held. The same two builds then finish.
 *
 * So do not "simplify" this to a direct call, and do not give a third call
 * here its own next.revalidate expecting the timeout to hold.
 */
const cachedHubFacts = unstable_cache(fetchHubFacts, ["community-hub-facts"], {
  revalidate: FACTS_REVALIDATE_SECONDS,
});

/**
 * The facts for the hub's two cards, or as many of them as could be had.
 *
 * No API host, no calls. API_BASE_URL is undefined in a build environment
 * that sets neither backend variable, and both calls could then only fail:
 * the URL would begin "undefined/api/v1/...". The guard skips them. It is not
 * what keeps the build from hanging on a bad host, though: the signal is, for
 * a malformed host as much as for a slow one, so neither replaces the other.
 * (The hang app/sitemap.ts records came from fetches with NO signal.)
 *
 * The catch is for the cache itself, which can throw outside a request, and
 * keeps this function's one promise: it never costs the page anything.
 */
export async function loadHubFacts(): Promise<HubFacts> {
  if (!API_BASE_URL) return {};
  try {
    return await cachedHubFacts();
  } catch {
    return {};
  }
}
