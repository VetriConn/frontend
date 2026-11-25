"use client";

import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { localeNames, locales, type Locale } from "@/i18n/routing";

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
export function LanguageSwitcher({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("LanguageSwitcher");
  const active = useLocale();
  // Locale-free, so "/jobs?q=chef" stays put when the language changes.
  const pathname = usePathname();

  return (
    <nav
      aria-label={t("label")}
      className={clsx("flex items-center gap-1", className)}
    >
      {locales.map((locale: Locale, index) => {
        const isActive = locale === active;
        return (
          <span key={locale} className="flex items-center">
            {index > 0 && (
              <span className="px-1 text-gray-300" aria-hidden="true">
                |
              </span>
            )}
            <Link
              href={pathname}
              locale={locale}
              onClick={onNavigate}
              // The active language is still a link rather than a disabled
              // span: it is a valid self-referencing URL, and aria-current
              // is what tells assistive tech which one is in force.
              aria-current={isActive ? "true" : undefined}
              lang={locale}
              title={isActive ? undefined : t("switchTo", { language: localeNames[locale] })}
              className={clsx(
                "font-open-sans text-sm no-underline transition-colors",
                // 44px target: this sits in a header an older visitor taps.
                "min-h-[44px] inline-flex items-center px-2",
                isActive
                  ? "font-bold text-primary"
                  : "font-semibold text-text hover:text-primary",
              )}
            >
              {/* The language names itself, so a reader who cannot read the
                  current language can still recognise their own. */}
              {localeNames[locale]}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
