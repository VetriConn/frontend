"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

/**
 * Route-level error boundary. Without this file every runtime error in
 * production showed Next's unstyled default crash screen (R3 #35), the one
 * surface guaranteed to appear at the worst possible moment.
 *
 * It sits inside app/[locale], so NextIntlClientProvider is above it and the
 * copy below is translated. The deeper fallback for an error that escapes
 * even this is app/global-error.tsx, which cannot be translated: it replaces
 * the whole document, providers included, so it has no catalogue to read.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("Errors");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="min-h-[60vh] flex items-center justify-center px-4 bg-white"
    >
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">
          {t("errorHeading")}
        </h1>
        <p className="text-gray-600 mb-8 leading-relaxed">{t("errorBody")}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center px-6 py-3 min-h-[48px] rounded-full bg-primary text-white font-semibold hover:bg-primary-hover transition-colors"
          >
            {t("tryAgain")}
          </button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages --
              A hard navigation on purpose. This is the error boundary, so
              the client state that produced the error is exactly what a
              soft <Link> navigation would carry over to the next page. The
              bare "/" is resolved to the reader's locale by the proxy. */}
          <a
            href="/"
            className="inline-flex items-center justify-center px-6 py-3 min-h-[48px] rounded-full border border-gray-300 text-gray-800 font-semibold hover:bg-gray-50 transition-colors no-underline"
          >
            {t("goHome")}
          </a>
        </div>
      </div>
    </main>
  );
}
