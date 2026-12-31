import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { localeAlternates, localeUrl } from "@/lib/seo";
import { API_CONFIG } from "@/lib/api-config";
import { locales } from "@/i18n/routing";

// Regenerate at most hourly - the board changes on a 6-hour scrape cadence.
export const revalidate = 3600;

/*
  How long one page of a sweep may take.

  Next gives the whole route sixty seconds at build time, and a sweep can ask
  for ten pages, so an API that is merely slow rather than absent is enough to
  spend that budget and fail the build. A listing missing from the sitemap for
  an hour costs nothing; a failed deployment costs the release.

  The ceiling only holds because of WHERE the fetch is made: see
  fetchSweepPage below. A signal handed to a fetch that Next's data cache is
  looking after is thrown away exactly when it is needed.
*/
const FETCH_TIMEOUT_MS = 8000;

/*
  How long a swept page is kept. The same hour as `revalidate` above, which
  has to be written there as a literal because Next reads it statically.
*/
const SWEEP_REVALIDATE_SECONDS = 3600;

interface SitemapJob {
  _id: string;
  id?: string;
  createdAt?: string;
}

/** Only the two fields the sitemap reads off an event. */
interface SitemapEvent {
  _id: string;
  updatedAt?: string;
}

/** One page of a sweep: the rows the sitemap needs, and how many pages exist. */
interface SweepPage<Kept> {
  items: Kept[];
  totalPages: number;
}

/**
 * One page of a public list, bounded in time.
 *
 * It THROWS when the API does not answer 200 or does not answer in time,
 * rather than returning an empty page. This function is cached, and a
 * returned value is kept for an hour: "the API was down for a moment" must
 * not become "there are no jobs" until the next regeneration.
 *
 * It keeps only the fields the sitemap reads, so what is cached is a few
 * ids and dates and not a hundred whole listings.
 */
async function fetchSweepPage<Row, Kept>(
  url: string,
  keep: (row: Row) => Kept,
): Promise<SweepPage<Kept>> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Sitemap sweep got ${res.status} from ${url}`);
  const body = (await res.json()) as {
    data?: Row[];
    pagination?: { totalPages?: number };
  };
  return {
    items: (body.data ?? []).map(keep),
    totalPages: body.pagination?.totalPages ?? 1,
  };
}

/*
  The sweeps are cached HERE, with unstable_cache, and not by giving each
  fetch a `next: { revalidate }` of its own. That is what makes the timeout
  above real, and it is not a performance choice.

  A fetch with its own next.revalidate is kept by Next's data cache. That
  works until an entry goes stale: when Next refreshes a stale entry during a
  static render it drops the caller's AbortSignal (patch-fetch.js, "don't
  pass through signal when revalidating"), so the call is bounded by nothing.
  A build restores the cache of the build before it, so that is nearly every
  production build after the first. This file had exactly that: an 8 second
  signal beside next.revalidate, which held on a cold cache and nowhere else.
  Measured with two builds, the second against a two-hour-old cache and an
  API that accepted the connection and never answered: /sitemap.xml timed out
  at sixty seconds three times and the build failed.

  Inside unstable_cache Next treats a fetch as uncached, so there is no entry
  to go stale and the signal reaches the request. The cache one level up then
  does two useful things on a stale entry during a build: it refreshes in the
  foreground, so the sitemap is not an hour behind, and if the refresh throws
  it returns the value it already had. So a hung API costs eight seconds and
  the sitemap keeps its last good list, where it used to cost the deployment.

  One entry per page rather than one per sweep, so a failure on page three
  does not throw away pages one and two, and a partial sweep is never cached
  as though it were the whole one.

  So do not "simplify" a sweep back to a bare fetch with next.revalidate.
  __tests__/app/sitemap.test.ts fails if one comes back.
*/
const jobsPage = unstable_cache(
  (apiBase: string, page: number) =>
    fetchSweepPage<SitemapJob, SitemapJob>(
      `${apiBase}/api/v1/jobs?page=${page}&limit=100`,
      ({ _id, id, createdAt }) => ({ _id, id, createdAt }),
    ),
  ["sitemap-jobs"],
  { revalidate: SWEEP_REVALIDATE_SECONDS },
);

const eventsPage = unstable_cache(
  (apiBase: string, page: number) =>
    fetchSweepPage<SitemapEvent, SitemapEvent>(
      `${apiBase}/api/v1/events?when=all&page=${page}&limit=100`,
      ({ _id, updatedAt }) => ({ _id, updatedAt }),
    ),
  ["sitemap-events"],
  { revalidate: SWEEP_REVALIDATE_SECONDS },
);

/** A page that exists in every locale, with its crawl hints. */
interface StaticEntry {
  /** Locale-independent, leading-slashed. "" is the home page. */
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}

const STATIC_PAGES: StaticEntry[] = [
  { path: "", changeFrequency: "weekly", priority: 1.0 },
  { path: "/jobs", changeFrequency: "daily", priority: 0.9 },
  /*
    The community hub, and the two lists it holds.

    All three are listed in their own right. The hub is what the header links
    to, and the lists are where the content is, so leaving either out would
    hide live indexable pages from a crawler that has not followed every link.
  */
  // Daily, like the news list: each of its cards shows the top of a list.
  { path: "/community", changeFrequency: "daily", priority: 0.7 },
  // Events are written by hand and most of them are weeks out, so the list
  // changes far less often than the board does.
  { path: "/events", changeFrequency: "weekly", priority: 0.8 },
  /*
    The news list, and only the list.

    Individual items are not ours to enumerate: each one is a link to the
    department's own page, which that department's sitemap already carries. A
    crawler following this page reaches them, and listing canada.ca URLs under
    our hostname would be claiming pages we do not serve.

    Daily, because the feeds are fetched every three hours and the first page
    turns over with them.
  */
  { path: "/news", changeFrequency: "daily", priority: 0.7 },
  { path: "/about", changeFrequency: "monthly", priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.5 },
  { path: "/signup", changeFrequency: "monthly", priority: 0.5 },
  { path: "/signin", changeFrequency: "monthly", priority: 0.3 },
  // The legal pages were missing from the sitemap entirely. They are public,
  // indexable, and linked from every footer, so a crawler finds them anyway;
  // listing them makes the French versions discoverable at the same time.
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/cookies", changeFrequency: "yearly", priority: 0.3 },
];

/**
 * sitemap.xml: every static page and every live job, in both locales.
 *
 * Each URL carries the `alternates.languages` block as well as appearing in
 * its own right. That pairing is what tells a search engine that /en/about
 * and /fr/about are the same page in two languages rather than two pages
 * competing for the same queries, and it is what gets the French pages
 * served to French-speaking searchers.
 *
 * The job list is fetched from the public API, bounded, and failure-safe:
 * a backend hiccup yields the static sitemap rather than an error.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  /*
    No API host, no sweeps.

    API_CONFIG.BASE_URL reads NEXT_PUBLIC_BACKEND_URL_DEV or _PROD, and a
    build environment that sets neither leaves it undefined. The URL below
    then reads "undefined/api/v1/...", which fetch cannot parse.

    That used to be survivable by accident: the thrown TypeError landed in the
    catch and the sitemap came out static-only. It stopped being survivable
    when a second sweep was added, because a fetch issued after one has
    already thrown inside the same render never settles. The build then sits
    on /sitemap.xml until Next times it out at sixty seconds, three times
    over, and fails.

    So the host is checked once, here, rather than being discovered through an
    exception per loop. Every sweep below is inside this guard.

    The guard is for a host that is missing. It is not what bounds a host that
    is there and does not answer: the signal in fetchSweepPage is, and neither
    replaces the other.
  */
  const apiBase = API_CONFIG.BASE_URL;

  const staticPages: MetadataRoute.Sitemap = STATIC_PAGES.flatMap((entry) =>
    locales.map((locale) => ({
      url: localeUrl(locale, entry.path),
      lastModified: now,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      alternates: { languages: localeAlternates(entry.path) },
    })),
  );

  const jobPages: MetadataRoute.Sitemap = [];
  if (apiBase) {
    try {
      // Bounded sweep: up to 10 pages of 100 covers a launch-scale board.
      for (let page = 1; page <= 10; page++) {
        const { items, totalPages } = await jobsPage(apiBase, page);
        for (const job of items) {
          const path = `/jobs/${job.id || job._id}`;
          const lastModified = job.createdAt ? new Date(job.createdAt) : now;
          /*
            A listing is listed under both locales even though the employer's
            text is not translated. The page chrome around it is, and the URL
            exists in both, so leaving the French one out of the sitemap would
            hide a page that is live and indexable.
          */
          for (const locale of locales) {
            jobPages.push({
              url: localeUrl(locale, path),
              lastModified,
              changeFrequency: "weekly",
              priority: 0.7,
              alternates: { languages: localeAlternates(path) },
            });
          }
        }
        if (page >= totalPages) break;
      }
    } catch {
      // A page that failed or timed out ends the sweep with what it has.
      // Static-only beats a 500 from the crawler's point of view.
    }
  }

  /*
    Events, swept the same way and with the same failure behaviour.

    `when=all` rather than the default: a career fair that has happened keeps
    its page, and a page that still answers belongs in the sitemap. Listing
    only the upcoming ones would quietly drop every event the week after it
    ran, which is the point at which people are most likely to be searching
    for what it was.

    Three pages of 100 rather than the board's ten: events are written by hand,
    so three hundred is already years of them.
  */
  const eventPages: MetadataRoute.Sitemap = [];
  if (apiBase) {
    try {
      for (let page = 1; page <= 3; page++) {
        const { items, totalPages } = await eventsPage(apiBase, page);
        for (const event of items) {
          const path = `/events/${event._id}`;
          const lastModified = event.updatedAt
            ? new Date(event.updatedAt)
            : now;
          for (const locale of locales) {
            eventPages.push({
              url: localeUrl(locale, path),
              lastModified,
              changeFrequency: "weekly",
              priority: 0.6,
              alternates: { languages: localeAlternates(path) },
            });
          }
        }
        if (page >= totalPages) break;
      }
    } catch {
      // Same reasoning as the board above.
    }
  }

  return [...staticPages, ...jobPages, ...eventPages];
}
