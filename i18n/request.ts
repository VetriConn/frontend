import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing, type Locale } from "./routing";
import type { Messages } from "@/messages/en";

/**
 * One entry per locale, imported explicitly rather than through a template
 * string. A bundler can see both modules this way, and the `Messages` return
 * type means a catalogue that has drifted out of shape fails the build here
 * rather than at the first missing key on a page.
 */
const catalogues: Record<Locale, () => Promise<{ default: Messages }>> = {
  en: () => import("@/messages/en"),
  fr: () => import("@/messages/fr"),
};

/**
 * Server-side locale configuration.
 *
 * `requestLocale` carries the `[locale]` segment the middleware matched. It is
 * undefined for the routes that live outside that segment (the dashboard, the
 * admin console, the auth callbacks), which render in English; falling back to
 * the default locale rather than calling notFound() is what lets those routes
 * keep working untouched.
 *
 * next-intl also documents a `next/root-params` route for this. Next 16.0.10
 * ships `next/root-params` with a stub type declaration, so importing from it
 * types as `any`; this file uses the typed API instead.
 */
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale: Locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    messages: (await catalogues[locale]()).default,
    /**
     * Dates, numbers and currency render Canadian in both languages: a salary
     * is in CAD whichever language the page is in.
     */
    timeZone: "America/Toronto",
  };
});
