"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";

/**
 * The stripped-back header for the auth and callback pages.
 *
 * Deliberately uses next/link rather than the locale-aware Link from
 * @/i18n/navigation. This component renders on both sides of the locale
 * boundary: /signin and /signup live under app/[locale], but
 * /auth/welcome and /auth/email_verification live under
 * app/(unlocalized), where a locale-aware Link would prepend a prefix those
 * routes do not have. A bare "/" is safe from either side, because the
 * middleware sends it to the reader's locale.
 */
export const AuthHeader = () => {
  const t = useTranslations("Nav");

  return (
    <header className="flex justify-between items-center w-full px-6 mobile:px-4 bg-white border-b border-[#E2E4E9]">
      <Link href="/" aria-label={t("goToHomepage")}>
        <Image
          src="/images/logo.png"
          alt="Vetriconn"
          width={360}
          height={164}
          priority
          sizes="160px"
          className="w-[160px] h-auto mobile:w-[120px]"
        />
      </Link>
      <p className="font-open-sans text-sm text-gray-500">
        {t("needHelp")}{" "}
        {/* The contact form is a section of the home page, not a route of its
            own. This pointed at /contact, which has never existed. */}
        <Link href="/#contact-section" className="text-primary">
          {t("contactSupport")}
        </Link>
      </p>
    </header>
  );
};
