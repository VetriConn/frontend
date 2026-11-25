"use client";

import { useTranslations } from "next-intl";

const LINK =
  "font-open-sans text-xs md:text-sm text-gray-500 hover:text-primary " +
  "transition-colors min-h-[44px] flex items-center";

export const AuthFooter = () => {
  const t = useTranslations("Nav");
  const currentYear = String(new Date().getFullYear());

  return (
    <footer className="flex flex-col md:flex-row justify-between items-center w-full py-4 px-4 md:px-6 gap-3 md:gap-0 bg-white border-t border-[#E2E4E9]">
      <p className="font-open-sans text-xs md:text-sm text-gray-500">
        {t("copyright", { year: currentYear })}
      </p>
      <div className="flex items-center gap-4">
        {/* Both of these pointed at the same external terms document, so
            "Privacy Policy" led to the terms. They are our own routes now,
            but still open in a new tab: this footer sits under the forgot and
            reset password forms, and a same-tab navigation would discard what
            somebody had already typed.
            Unprefixed on purpose. These stay plain anchors rather than the
            locale-aware Link, because this footer also renders under
            app/(unlocalized); the middleware resolves "/privacy" to the
            reader's locale on the way through. */}
        <a
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          {t("privacy")}
        </a>
        <span className="text-gray-300">|</span>
        <a
          href="/terms"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          {t("termsOfService")}
        </a>
      </div>
    </footer>
  );
};
