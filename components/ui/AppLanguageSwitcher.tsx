"use client";

import clsx from "clsx";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/hooks/useLanguage";
import { localeNames, localeShortNames, locales } from "@/i18n/routing";

/**
 * The English / French toggle for the signed-in pages.
 *
 * The public one is two links, because its pages have an address per
 * language. These have one address, so this is two buttons that save the
 * choice and redraw the page in place, keeping whatever is typed into it.
 */
export function AppLanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations("LanguageSwitcher");
  const { locale: active, setLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={clsx("flex items-center", className)}
    >
      {locales.map((locale, index) => {
        const isActive = locale === active;
        return (
          <span key={locale} className="flex items-center">
            {index > 0 && (
              <span className="text-gray-300" aria-hidden="true">
                |
              </span>
            )}
            <button
              type="button"
              lang={locale}
              aria-pressed={isActive}
              aria-label={
                isActive
                  ? localeNames[locale]
                  : t("switchTo", { language: localeNames[locale] })
              }
              onClick={() => {
                // Redrawn from the cookie. A failed save only costs the
                // person's other devices, and the settings page reports it.
                if (!isActive) setLanguage(locale).catch(() => {});
              }}
              className={clsx(
                "min-h-[44px] inline-flex items-center px-1.5 text-sm transition-colors",
                isActive
                  ? "font-bold text-primary"
                  : "font-semibold text-text hover:text-primary",
              )}
            >
              {localeShortNames[locale]}
            </button>
          </span>
        );
      })}
    </div>
  );
}
