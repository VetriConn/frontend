import { defineRouting } from "next-intl/routing";

/**
 * The two locales the site is published in.
 *
 * Canada is officially bilingual, so French is a market expectation here
 * rather than a feature. English stays the default: it is what every existing
 * inbound link, search result, and delivered email points at.
 */
export const locales = ["en", "fr"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/**
 * The BCP 47 tags that go in `<html lang>`, Open Graph, and hreflang.
 *
 * The route segment is the bare language ("/fr/jobs" reads better than
 * "/fr-CA/jobs" and is what visitors type), but everything a machine reads
 * gets the regional tag, because the copy is Canadian French and Canadian
 * English, not the European varieties of either.
 */
export const localeTags: Record<Locale, string> = {
  en: "en-CA",
  fr: "fr-CA",
};

/** Open Graph wants underscores where hreflang wants a hyphen. */
export const openGraphLocales: Record<Locale, string> = {
  en: "en_CA",
  fr: "fr_CA",
};

/** The language's own name for itself. The switcher's accessible name. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
};

/**
 * What the switcher prints. "English | Français" took more header width than
 * a two-option toggle deserves, next to five nav links and two buttons. The
 * codes are the same in both languages, so they are not translated copy, and
 * a French reader still recognises FR at a glance. The full name stays as
 * the accessible name and in the hover title, so nothing is lost to a screen
 * reader or to anyone who hesitates over it.
 */
export const localeShortNames: Record<Locale, string> = {
  en: "EN",
  fr: "FR",
};

/** Where the choice is kept: next-intl's own cookie, read by both trees. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const routing = defineRouting({
  locales,
  defaultLocale,
  /**
   * Both locales carry a prefix, so "/en/about" and "/fr/about" are
   * symmetrical and neither language is the implicit one. The middleware
   * redirects an unprefixed "/about" to the detected locale, which keeps
   * every old link working.
   */
  localePrefix: "always",
  /**
   * A first-time visitor is sent to the locale their browser asks for, and
   * after that the NEXT_LOCALE cookie the middleware sets wins. This is why
   * the choice survives navigation even when a link omits the prefix.
   */
  localeDetection: true,
  localeCookie: { name: LOCALE_COOKIE, maxAge: 60 * 60 * 24 * 365 },
});
