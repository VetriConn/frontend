import type { MetadataRoute } from "next";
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
*/
const FETCH_TIMEOUT_MS = 8000;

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
        const res = await fetch(
          `${apiBase}/api/v1/jobs?page=${page}&limit=100`,
          {
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          },
        );
        if (!res.ok) break;
        const body = (await res.json()) as {
          data?: SitemapJob[];
          pagination?: { totalPages?: number };
        };
        const jobs = body.data ?? [];
        for (const job of jobs) {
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
        if (!body.pagination?.totalPages || page >= body.pagination.totalPages)
          break;
      }
    } catch {
      // Static-only sitemap beats a 500 from the crawler's point of view.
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
        const res = await fetch(
          `${apiBase}/api/v1/events?when=all&page=${page}&limit=100`,
          {
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          },
        );
        if (!res.ok) break;
        const body = (await res.json()) as {
          data?: SitemapEvent[];
          pagination?: { totalPages?: number };
        };
        const events = body.data ?? [];
        for (const event of events) {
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
        if (!body.pagination?.totalPages || page >= body.pagination.totalPages)
          break;
      }
    } catch {
      // Same reasoning as the board above.
    }
  }

  return [...staticPages, ...jobPages, ...eventPages];
}
