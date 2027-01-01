"use client";

import { useTranslations } from "next-intl";
import { AuthHeader } from "@/components/ui/AuthHeader";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("Errors");

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Signup Header */}
      <AuthHeader />

      {/* 404 content, in the landmark the skip link points at. */}
      <main
        id="main-content"
        className="flex-1 flex items-center justify-center"
      >
        <div className="text-center px-6">
          {/* The numeral is the same in both languages, so it stays here
              rather than going through the catalogue.

              A step smaller below sm. At text-9xl the three digits are
              wider than a 320px phone once the reader has chosen the
              site's extra-large text, and the page scrolled sideways. */}
          <h1 className="text-8xl sm:text-9xl font-bold text-primary mb-4">
            404
          </h1>

          <h2 className="text-3xl font-semibold text-gray-800 mb-4">
            {t("notFoundHeading")}
          </h2>

          <p className="text-gray-600 mb-8 max-w-md mx-auto">
            {t("notFoundBody")}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col md:flex-row gap-4 md:gap-6 justify-center">
            <Link
              href="/"
              className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-medium no-underline"
            >
              {t("goHome")}
            </Link>

            <button
              onClick={() => window.history.back()}
              className="px-6 py-3 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              {t("goBack")}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
