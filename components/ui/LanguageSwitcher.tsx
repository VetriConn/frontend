"use client";

import { Suspense } from "react";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { useLanguage } from "@/hooks/useLanguage";
import {
  localeNames,
  localeShortNames,
  locales,
  type Locale,
} from "@/i18n/routing";

/**
 * The English / French toggle.
 *
 * Two plain links rather than a dropdown, for three reasons. They work with
 * JavaScript turned off, which matters because this is the control that gets
 * a French speaker out of a page they cannot read. A crawler can follow them,
 * which is what makes the French pages discoverable alongside the hreflang
 * tags. And both options are visible without opening anything, which is the
 * right call for an audience of retirees: a menu that has to be found and
 * opened is a menu some readers will not find.
 *
 * usePathname() here is next-intl's, not Next's, so it returns the path with
 * the locale segment already stripped ("/jobs", not "/en/jobs"). Passing that
 * to a <Link locale="fr"> swaps the language while staying on the same page,
 * which is what makes the choice survive navigation: every subsequent link in
 * the page is rendered by the same locale-aware Link and keeps the prefix.
 */
interface LanguageSwitcherProps {
  className?: string;
  onNavigate?: () => void;
}

export function LanguageSwitcher(props: LanguageSwitcherProps) {
  /*
   * useSearchParams() takes a statically rendered route out of prerendering
   * unless it sits under a Suspense boundary, and this switcher is in the
   * header and the footer of every page. The fallback is the same switcher
   * with no query string, which is the right answer for the pages that have
   * no query to keep, and it means the static HTML still carries real links
   * for crawlers and for readers without JavaScript.
   */
  return (
    <Suspense fallback={<SwitcherLinks {...props} query="" />}>
      <SwitcherWithQuery {...props} />
    </Suspense>
  );
}

function SwitcherWithQuery(props: LanguageSwitcherProps) {
  const query = useSearchParams().toString();
  return <SwitcherLinks {...props} query={query} />;
}

function SwitcherLinks({
  className,
  onNavigate,
  query,
}: LanguageSwitcherProps & { query: string }) {
  const t = useTranslations("LanguageSwitcher");
  const active = useLocale();
  const { saveToAccount } = useLanguage();
  // Locale-free: next-intl's usePathname strips the /en or /fr segment.
  const pathname = usePathname();
  /*
   * The search string has to be carried by hand. usePathname() returns the
   * path alone, so until this was added, switching language on a filtered or
   * searched board threw the reader back to an unfiltered page and made them
   * start again. The board is the one page where that cost anything, and it
   * is also the page where a French reader is most likely to switch.
   */
  const href = query ? `${pathname}?${query}` : pathname;

  return (
    <nav
      aria-label={t("label")}
      className={clsx("flex items-center", className)}
    >
      {locales.map((locale: Locale, index) => {
        const isActive = locale === active;
        return (
          <span key={locale} className="flex items-center">
            {index > 0 && (
              <span className="text-gray-300" aria-hidden="true">
                |
              </span>
            )}
            <Link
              href={href}
              locale={locale}
              onClick={() => {
                // The link does the switching. A failed save only costs the
                // person's other devices.
                saveToAccount(locale).catch(() => {});
                onNavigate?.();
              }}
              // The active language is still a link rather than a disabled
              // span: it is a valid self-referencing URL, and aria-current
              // is what tells assistive tech which one is in force.
              aria-current={isActive ? "true" : undefined}
              // The link prints a code, so the accessible name has to carry
              // the language itself. Without this a screen reader announces
              // "EN", which is not a language to anybody who cannot see the
              // pair side by side.
              aria-label={
                isActive
                  ? localeNames[locale]
                  : t("switchTo", { language: localeNames[locale] })
              }
              lang={locale}
              title={isActive ? undefined : t("switchTo", { language: localeNames[locale] })}
              className={clsx(
                "font-open-sans text-sm no-underline transition-colors",
                // 44px target: this sits in a header an older visitor taps.
                // The height is the tap target and stays; only the width was
                // ever the problem.
                "min-h-[44px] inline-flex items-center px-1.5",
                isActive
                  ? "font-bold text-primary"
                  : "font-semibold text-text hover:text-primary",
              )}
            >
              {/* The code, not the full name: see localeShortNames. The
                  full name is the accessible name and the hover title. */}
              {localeShortNames[locale]}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
