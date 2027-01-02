"use client";

import { useTranslations } from "next-intl";

/**
 * A failed list fetch, said plainly. Rendering the cheerful empty state on an
 * API error told people their data was gone ("No postings yet") when the
 * request had simply failed.
 */
export function ListLoadError({
  what,
  onRetry,
}: {
  /** e.g. "your postings", already in the reader's language. */
  what: string;
  onRetry: () => void;
}) {
  const t = useTranslations("Shared.listLoadError");
  return (
    <div className="bg-white rounded-xl border border-red-200 p-10 text-center">
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        {t("title", { what })}
      </h3>
      <p className="text-gray-600 mb-6">
        {t("message")}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center px-5 py-2.5 min-h-[44px] rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover"
      >
        {t("retry")}
      </button>
    </div>
  );
}
