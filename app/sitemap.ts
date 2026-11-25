import type { MetadataRoute } from "next";
import { localeAlternates, localeUrl } from "@/lib/seo";
import { API_CONFIG } from "@/lib/api-config";
import { locales } from "@/i18n/routing";

// Regenerate at most hourly - the board changes on a 6-hour scrape cadence.
export const revalidate = 3600;

interface SitemapJob {
  _id: string;
  id?: string;
  createdAt?: string;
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
  try {
    // Bounded sweep: up to 10 pages of 100 covers a launch-scale board.
    for (let page = 1; page <= 10; page++) {
      const res = await fetch(
        `${API_CONFIG.BASE_URL}/api/v1/jobs?page=${page}&limit=100`,
        { next: { revalidate: 3600 } },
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

  return [...staticPages, ...jobPages];
}
