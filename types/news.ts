/**
 * The NewsArticle record and its vocabulary.
 *
 * Mirrors src/types/NewsArticle.ts and src/validators/schemas/news.schema.ts
 * in the backend. The category list is repeated rather than imported because
 * the two repositories do not share a package; it is the API's contract, so a
 * value added there has to be added here before the frontend can filter or
 * label it.
 *
 * There is no `language` field, and adding one now would be a lie. The feeds
 * are the English Canada.ca endpoints, items carry no language, and a request
 * to fetch the French releases as well is with the backend but has not
 * shipped (../backend/docs/events-and-news/07-known-gaps.txt, 3). A filter
 * built on a field that does not exist would be a control that cannot work.
 * What the screens do instead is mark the English text as English: see
 * app/[locale]/news/page.tsx.
 */

export const NEWS_CATEGORIES = ["veterans", "defence", "seniors"] as const;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

/**
 * A news item as the PUBLIC route returns it.
 *
 * The controller projects to title, excerpt, url, publisher, category and
 * published_at, so `hidden` and `source_name` are deliberately absent rather
 * than declared and ignored: the public list carries only visible items, and
 * which feed an item arrived on is an operational detail.
 *
 * There is no article body and there will not be one. The module stores a
 * credited excerpt and a link, never the piece itself or its image, which is
 * the condition Canada.ca's terms attach to reproduction
 * (../backend/docs/events-and-news/06-rules-and-traps.txt rule 1). Anything
 * rendering this type sends the reader to `url` for the rest.
 */
export interface NewsItem {
  _id: string;
  title: string;
  /** Plain text, at most 300 characters plus an ellipsis. Never HTML. */
  excerpt: string;
  /** The article on the publisher's own site. Also the upsert key. */
  url: string;
  /** The department named on the item, or the feed's own publisher. */
  publisher: string;
  category: NewsCategory;
  published_at: string;
}

/**
 * A news item as the ADMIN route returns it: the whole document, hidden ones
 * included. The admin list runs no projection, so these fields are present.
 */
export interface AdminNewsItem extends NewsItem {
  /** Set by an admin to keep the item off the public list. */
  hidden: boolean;
  /** The feed, as ScraperRun and the pause switch name it. */
  source_name: string;
  createdAt?: string;
  updatedAt?: string;
}

/** The filters GET /api/v1/news accepts. */
export interface NewsListQuery {
  page?: number;
  limit?: number;
  category?: NewsCategory;
}
