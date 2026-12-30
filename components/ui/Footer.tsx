"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
// One family for both, matching the contact section. These were Line Awesome
// and Feather respectively, two weights, two corner radii, and neither of
// them the official mark.
import { FaFacebookF, FaLinkedinIn } from "react-icons/fa6";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";

const LINK =
  "font-open-sans text-sm md:text-base text-text opacity-80 no-underline " +
  "transition-colors duration-200 hover:text-primary min-h-[44px] flex items-center";

const HEADING = "font-open-sans text-sm md:text-base font-bold text-text mb-1";

const SOCIAL =
  "text-primary text-lg md:text-xl transition-colors duration-200 " +
  "hover:text-primary-hover min-h-[44px] min-w-[44px] flex items-center justify-center";

/**
 * A client component, and it has to be one.
 *
 * Nothing here is interactive except the language switcher, so a server
 * component reading getTranslations would be the natural choice. But four of
 * the pages that render this footer are themselves "use client" (/about,
 * /faq, the 404, and the job detail view), and a client component cannot
 * render an async server component. Making the footer a client component
 * works from both sides: server pages can render it too.
 *
 * It renders in both trees. On the public pages the locale comes from the
 * route; under app/(unlocalized) it falls back to English, which is correct
 * there because those pages are not translated.
 */
const Footer = () => {
  const t = useTranslations("Nav");

  return (
    <footer className="bg-[#f2f2f2] pt-6 pb-4 rounded-b-lg box-border w-full mobile:pt-4 mobile:pb-3">
      {/* The tint runs the full width; the content inside it does not. Without
          this the footer spanned the whole viewport while the header stopped at
          1600px, so the two logos sat at different distances from the edge on
          any wide screen. Same cap and same px-6 as the header's nav, so the
          columns line up down the page. */}
      <div className="max-w-[1600px] mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-8 md:gap-8 items-start">
          {/* Brand */}
          <div className="flex flex-col items-start gap-3">
            <Image
              src="/images/logo.png"
              alt="Vetriconn"
              width={360}
              height={164}
              sizes="162px"
              className="w-[162px] h-auto mobile:w-[110px]"
            />
            {/* Explicit width at both sizes. w-auto lost to the global img rule,
                so the box stretched to the full column and object-fit: fill
                squashed the artwork inside it, which read as a badge floating
                in the middle of the column rather than sitting under the logo. */}
            <Image
              src="/badge.svg"
              alt={t("badgeAlt")}
              height={40}
              width={140}
              className="block w-[140px] h-auto object-contain mobile:w-[98px]"
              loading="lazy"
            />
            {/* Second place a reader can change language, for anyone who
                reached the bottom of a page in the wrong one without
                noticing the header control. */}
            <LanguageSwitcher className="-ml-2" />
          </div>

          {/* Two items each, so two columns at every width. Stacked, these ran
              to nearly 500px of footer on a phone with most of it empty. */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-6 md:gap-x-12">
            <div className="flex flex-col">
              <div className={HEADING}>{t("footerPoliciesHeading")}</div>
              {/* All three were once one Notion page, or a link to it. The
                  terms now live on our own route: the text is in version
                  control, so what a reader agreed to on a given date is
                  recoverable, and nobody can edit or unpublish it from
                  outside the repo. "Privacy Guide" pointed at that same
                  Notion URL, so there was no route to a privacy policy from
                  anywhere on the site. The terms have referred to a Privacy
                  Policy and a Cookie Policy since July 2025; both now exist
                  and are linked here. */}
              <Link href="/terms" className={LINK}>
                {t("terms")}
              </Link>
              <Link href="/privacy" className={LINK}>
                {t("privacy")}
              </Link>
              <Link href="/cookies" className={LINK}>
                {t("cookies")}
              </Link>
            </div>
            <div className="flex flex-col">
              <div className={HEADING}>{t("footerCompanyHeading")}</div>
              <Link href="/jobs" className={LINK}>
                {t("jobs")}
              </Link>
              <Link href="/community" className={LINK}>
                {t("community")}
              </Link>
              <Link href="/about" className={LINK}>
                {t("about")}
              </Link>
              <Link href="/faq" className={LINK}>
                {t("faq")}
              </Link>
            </div>
          </div>
        </div>

        {/* Copyright and social */}
        <div className="mt-6 md:mt-8 bg-[#e8e8e8] rounded-lg py-2 px-4 md:px-6 flex flex-col-reverse md:flex-row items-center justify-between gap-1 md:gap-0">
          <div className="font-open-sans text-xs md:text-sm font-normal text-primary text-center">
            {/*
              The year goes through the catalogue as a placeholder rather than
              being concatenated, because the sentence around it differs: the
              French reads "Tous droits réservés" where the English reads
              "All rights reserved". Passing it as a plain string keeps
              next-intl from formatting it as a number and printing "2,026".
            */}
            {t("copyright", { year: String(new Date().getFullYear()) })}
          </div>
          <div className="flex gap-2 md:gap-3">
            <a
              href="https://www.facebook.com/profile.php?id=61580233844003"
              aria-label={t("facebook")}
              target="_blank"
              rel="noopener noreferrer"
              className={SOCIAL}
            >
              <FaFacebookF aria-hidden="true" />
            </a>
            <a
              href="https://www.linkedin.com/company/vetriconn-inc/"
              aria-label={t("linkedin")}
              target="_blank"
              rel="noopener noreferrer"
              className={SOCIAL}
            >
              <FaLinkedinIn aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
