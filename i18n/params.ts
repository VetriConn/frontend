import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { locales, type Locale } from "./routing";

/**
 * Reads and narrows the `locale` route param.
 *
 * Next 16 generates the types for route params itself, and it types a
 * dynamic segment as `string`: a page cannot declare `params` as
 * `Promise<{ locale: Locale }>` without failing the build's route-type
 * validation. So every page and layout under app/[locale] takes the param as
 * `string` and passes it through here, which validates it once and hands
 * back the narrowed union that next-intl and lib/seo expect.
 *
 * It is also the guard. app/[locale]/layout.tsx rejects an unpublished
 * locale, but Next renders layouts and pages independently, so the page
 * checking for itself is what makes "no unchecked value ever reaches the
 * catalogue lookup" true rather than merely likely.
 *
 * Accepts params objects carrying other segments too (`{ id, locale }` on
 * the job detail route), since those are structurally assignable.
 */
export async function resolveLocale(
  params: Promise<{ locale: string }>,
): Promise<Locale> {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  return locale;
}
