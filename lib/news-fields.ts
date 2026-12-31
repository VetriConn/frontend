/**
 * Labels for the news vocabulary.
 *
 * Same pattern as lib/event-fields.ts: each category code maps to a key in the
 * catalogue, so the words live with all the other copy and exist in both
 * languages, rather than being a second English list beside the codes.
 *
 * There is no admin counterpart here. The news console shows the publisher and
 * the feed name, both of which the API already returns as readable strings, so
 * it never has to say a category code out loud and needs no de-slugged English
 * fallback.
 */

import type { Messages } from "@/messages/en";
import type { NewsCategory } from "@/types/news";

/**
 * A key in the `News` namespace.
 *
 * Typed against the catalogue so `t(NEWS_CATEGORY_KEYS[category])` checks like
 * any other t() call: rename a key in messages/en.ts and this file fails
 * `tsc --noEmit` rather than rendering MISSING_MESSAGE to a visitor.
 */
type NewsKey = Extract<keyof Messages["News"], string>;

/** The `News` catalogue key for each category. */
export const NEWS_CATEGORY_KEYS: Record<NewsCategory, NewsKey> = {
  veterans: "categoryVeterans",
  defence: "categoryDefence",
  seniors: "categorySeniors",
};

/**
 * The language the headlines are written in.
 *
 * One constant, read wherever feed text is shown: the `lang` on every title,
 * excerpt and publisher name, the `hrefLang` on every outbound link, and the
 * news list's test for whether it owes its reader a note about it. The feeds
 * are the English Canada.ca endpoints and a NewsArticle carries no language
 * field, so today this is a fact about every item. The day the backend ships
 * one, this becomes `item.language` and every reader of it follows.
 *
 * It lives here rather than in the news page because the community hub shows
 * a headline too, and an English headline on /fr/community needs marking for
 * exactly the reason one on /fr/news does.
 */
export const HEADLINE_LANGUAGE = "en";

/**
 * The zone the publication date is read in.
 *
 * A release timestamped 02:00 UTC is the evening before in every Canadian
 * zone, so an unpinned formatter would print whichever day the rendering
 * machine happened to be in: Eastern on one deploy, UTC on the next. Pinned
 * to Eastern because that is the day the department itself dated the release,
 * which is the date a reader comparing a headline against canada.ca will see.
 *
 * Unlike an event, a news item has no zone of its own to read: nothing about
 * a press release happens at an hour. Only the date is shown, for the same
 * reason.
 */
const PUBLISHED_TIME_ZONE = "America/Toronto";

/** A headline's publication date, in the reader's language. */
export function formatPublished(iso: string, locale: string): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone: PUBLISHED_TIME_ZONE,
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(instant);
}
