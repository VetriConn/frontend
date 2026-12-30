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
