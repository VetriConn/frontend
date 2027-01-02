import { cookies, headers } from "next/headers";
import { hasLocale } from "next-intl";
import { LOCALE_COOKIE, routing, type Locale } from "./routing";

/**
 * The language of a page with no locale in its address: the dashboard, the
 * admin console, the auth callbacks.
 *
 * Those addresses sit in delivered emails, so they stay as they are and the
 * language travels beside them, in the cookie the public site already keeps.
 * The account holds the lasting copy (hooks/useLanguage.ts writes both, and
 * signing in writes the account's choice back to the cookie).
 *
 * With no cookie the browser's first language decides, which is what the
 * middleware does for the public site.
 */
export async function getAppLocale(): Promise<Locale> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (hasLocale(routing.locales, saved)) return saved;

  const preferred = (await headers()).get("accept-language")?.slice(0, 2);
  return hasLocale(routing.locales, preferred)
    ? preferred
    : routing.defaultLocale;
}
