import { useFormatter, useLocale, useTranslations } from "next-intl";

/**
 * How long ago something happened ("5m ago"), or the date itself from a week
 * on, in the reader's language.
 */
export function useRelativeTime() {
  const t = useTranslations("App.hiring.relativeTime");
  const format = useFormatter();
  const locale = useLocale();

  return (value?: string | Date): string => {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return t("recently");

    const elapsed = Date.now() - date.getTime();
    const minutes = Math.floor(elapsed / 60000);
    const hours = Math.floor(elapsed / 3600000);
    const days = Math.floor(elapsed / 86400000);

    if (minutes < 1) return t("justNow");
    if (minutes < 60) return t("minutes", { count: minutes });
    if (hours < 24) return t("hours", { count: hours });
    if (days < 7) return t("days", { count: days });

    // An all-figures French date can be read either way round, so it names
    // the month.
    return format.dateTime(date, {
      year: "numeric",
      month: locale === "fr" ? "short" : "numeric",
      day: "numeric",
    });
  };
}
