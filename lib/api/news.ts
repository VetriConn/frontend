/**
 * News API Service
 *
 * The public list, the admin moderation pair, and the manual scrape trigger.
 *
 * Paths are written out inline, as lib/api/jobs.ts and lib/api/events.ts do.
 * API_CONFIG.ENDPOINTS covers auth, the user and the contact form and nothing
 * added since, so a new module following it would be adding to a map only a
 * third of the API uses.
 */

import {
  apiFetch,
  API_BASE_URL,
  ApiEnvelope,
  PaginatedApiEnvelope,
} from "./client";
import type { ScraperSourceSummary } from "./jobs";
import type { AdminNewsItem, NewsItem, NewsListQuery } from "@/types/news";

/** The pagination block the backend's paginated() envelope carries. */
export type NewsPagination = NonNullable<
  PaginatedApiEnvelope<NewsItem[]>["pagination"]
>;

export interface NewsPage {
  news: NewsItem[];
  /** Absent when the response carried no envelope. */
  pagination?: NewsPagination;
}

export interface AdminNewsPage {
  news: AdminNewsItem[];
  pagination?: NewsPagination;
}

const NEWS = `${API_BASE_URL}/api/v1/news`;

/**
 * GET /api/v1/news: visible headlines, newest first.
 *
 * `category` is appended only when it has a value, because an empty string
 * reaches the schema as a value and fails its enum, so "no category filter"
 * has to be an absent parameter rather than an empty one.
 */
export async function getNews(
  options: NewsListQuery = {},
  /**
   * For a caller that must not wait indefinitely. Honoured only while Next's
   * data cache holds no stale entry for this request: when Next refreshes a
   * stale one during a static render it removes the signal. A caller that
   * needs the deadline to hold regardless has to call from inside
   * unstable_cache, as lib/community-hub.ts does and explains.
   */
  signal?: AbortSignal,
): Promise<NewsPage> {
  const { page = 1, limit = 12 } = options;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (options.category) params.set("category", options.category);

  const response = await apiFetch<PaginatedApiEnvelope<NewsItem[]>>(
    `${NEWS}?${params.toString()}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      // The route sends s-maxage=300, so matching it here lets Next hold a
      // results page for the same five minutes the edge does. The scraper runs
      // every three hours, so nothing is lost by it. In the browser fetch
      // ignores the `next` key.
      next: { revalidate: 300 },
      signal,
    },
  );
  return { news: response.data ?? [], pagination: response.pagination };
}

// ─── Admin ───────────────────────────────────────────────────────────────────

/**
 * GET /api/v1/news/admin/all: every item, hidden ones included.
 *
 * `hidden` undefined asks for both, which is what the console's "All" tab
 * wants. The parameter is the string "true" or "false" on the wire, so a
 * boolean false still has to be sent rather than dropped as falsy.
 */
export async function adminListNews(
  hidden?: boolean,
  page = 1,
  limit = 20,
): Promise<AdminNewsPage> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (hidden !== undefined) params.set("hidden", String(hidden));

  const response = await apiFetch<PaginatedApiEnvelope<AdminNewsItem[]>>(
    `${NEWS}/admin/all?${params.toString()}`,
    { method: "GET" },
  );
  return { news: response.data ?? [], pagination: response.pagination };
}

/**
 * PATCH /api/v1/news/admin/:id: take an item off the public list, or put it
 * back.
 *
 * There is no delete, by design: the next scraper run would insert a deleted
 * item again while the feed still lists it
 * (../backend/docs/events-and-news/03-decisions.txt D5).
 *
 * The reason is optional on the wire and the console always sends one. It is
 * recorded on the NEWS_VISIBILITY_CHANGED audit entry, which is the only place
 * the "why" of either direction is ever written down, so both hiding and
 * restoring ask for it.
 */
export async function adminSetNewsVisibility(
  id: string,
  hidden: boolean,
  reason?: string,
): Promise<AdminNewsItem> {
  const response = await apiFetch<ApiEnvelope<AdminNewsItem>>(
    `${NEWS}/admin/${id}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reason ? { hidden, reason } : { hidden }),
    },
  );
  return response.data;
}

/** What POST /news/admin/scrape answers: one run across every feed. */
interface NewsScrapeResult {
  results: ScraperSourceSummary[];
}

/**
 * Run the news scraper now instead of waiting for the three-hourly cron.
 *
 * The request stays open for the whole run, which walks every feed one at a
 * time against a single host, so the caller needs a pending state that
 * tolerates a slow answer. A feed that failed still comes back inside a 200,
 * with `error` set, so the caller has to look rather than trust the status.
 *
 * Gated on scraper.manage, which the backend grants to super_admin and
 * reviewer. That is a different pair from the content.moderate this module's
 * other admin calls need, so see components/pages/admin/NewsManager.tsx for
 * who is actually offered the button.
 */
export async function triggerNewsScrape(): Promise<ScraperSourceSummary[]> {
  const response = await apiFetch<ApiEnvelope<NewsScrapeResult>>(
    `${NEWS}/admin/scrape`,
    { method: "POST" },
  );
  return response.data?.results ?? [];
}
