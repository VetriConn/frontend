"use client";

import { useState } from "react";
import clsx from "clsx";
import { useTranslations } from "next-intl";
import { useToaster } from "@/components/ui/Toaster";
import { useLanguage } from "@/hooks/useLanguage";
import { localeNames, locales, type Locale } from "@/i18n/routing";

/** The saved language, as the settings pages offer it. */
export function LanguageSetting({
  hideLabel = false,
}: {
  /** For a caller whose own heading already names the group. */
  hideLabel?: boolean;
}) {
  const t = useTranslations("LanguageSwitcher");
  const { locale: active, setLanguage } = useLanguage();
  const { showToast } = useToaster();
  const [saving, setSaving] = useState(false);

  const choose = async (next: Locale) => {
    if (next === active) return;
    setSaving(true);
    try {
      await setLanguage(next);
    } catch {
      showToast({
        type: "error",
        title: t("saveFailedTitle"),
        description: t("saveFailedDescription"),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <fieldset disabled={saving}>
      <legend
        className={clsx("text-sm font-semibold text-gray-900", {
          "sr-only": hideLabel,
        })}
      >
        {t("label")}
      </legend>
      <p className="text-sm text-gray-500 mt-0.5 mb-3">{t("settingHelp")}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {locales.map((locale) => (
          <label
            key={locale}
            lang={locale}
            className={clsx(
              "flex items-center gap-3 min-h-[44px] px-4 py-3 rounded-xl border cursor-pointer text-sm font-semibold focus-within:ring-2 focus-within:ring-primary/30",
              locale === active
                ? "border-primary bg-primary/5 text-primary"
                : "border-gray-200 text-gray-700 hover:border-gray-300",
            )}
          >
            <input
              type="radio"
              name="language"
              value={locale}
              checked={locale === active}
              onChange={() => choose(locale)}
              className="accent-primary"
            />
            {localeNames[locale]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
