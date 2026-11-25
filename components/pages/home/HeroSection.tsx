import BrushUnderline from "@/components/ui/BrushUnderline";
import { HeroCarousel } from "./HeroCarousel";
import { HiOutlineArrowRight } from "react-icons/hi2";
import DottedBox from "@/public/images/dotted_box.svg";
import { getTranslations } from "next-intl/server";
// NextLink for the dashboard, which sits outside the locale segment; the
// locale-aware Link for the translated routes.
import NextLink from "next/link";
import { Link } from "@/i18n/navigation";

// The copy column is static, it renders on the server; only the carousel
// column (HeroCarousel) hydrates.
export const HeroSection = async () => {
  const t = await getTranslations("Home");
  const tCommon = await getTranslations("Common");

  // The four work types, read from Common because the home hero, the "who
  // it's for" band and the /about mission line all state the same list.
  const workTypes = [
    tCommon("partTime"),
    tCommon("fullTime"),
    tCommon("volunteer"),
    tCommon("remoteAndOnSite"),
  ];

  return (
    // The two-column treatment starts at xl, not lg.
    //
    // The copy column is 47% of the container, so at lg (1024) it is 411px
    // holding a 52px headline, four lines for six words, beside a paragraph
    // squeezed to three. Widening did not fix it either: the headline is
    // clamped against vw, so type and column grew together and it stayed four
    // lines at 1280. Stacked, the same headline gets the full ~912px and
    // reads in two. The split now waits until the column can carry it.
    <header className="bg-white relative overflow-hidden flex items-center py-12 md:py-16 xl:min-h-[82vh]">
      {/* Decorative dots */}

      {/* Top-left, in the band above the headline. It previously hung off the
          copy column at -left-40, outside the section's overflow bounds, so the
          grid was cut off; anchoring it to the hero and lifting it clear of the
          first line keeps the whole grid visible without touching the type. */}
      <DottedBox
        className="absolute top-4 lg:top-6 left-6 lg:left-10 z-0 w-24 lg:w-28 h-auto pointer-events-none hidden md:block"
        aria-hidden="true"
      />

      <div className="flex flex-col xl:flex-row items-center justify-between gap-10 xl:gap-16 relative w-full max-w-[1600px] mx-auto px-[5%] md:px-10 lg:px-14 xl:text-left text-center">
        <div className="w-full xl:w-[47%] max-w-2xl relative">
          {/* One emphasis device. The words carried italic AND an underline AND
              a colour before, and the underline read as a link.

              The headline is assembled from six catalogue keys rather than one
              string with inline tags, because French puts the pieces in a
              different order: "Relier les retraités et les vétérans à un
              travail qui a du sens". A single string with embedded markup
              would have locked in the English word order. */}
          <h1 className="font-lato text-[clamp(2.25rem,1.2rem+3.6vw,3.25rem)] xl:text-[clamp(2.5rem,1.2rem+3vw,4.25rem)] leading-[1.05] tracking-[-0.025em] font-bold text-text mb-6">
            {t("heroHeadline.lead")}{" "}
            <BrushUnderline>{t("heroHeadline.retirees")}</BrushUnderline>{" "}
            {t("heroHeadline.and")}{" "}
            <BrushUnderline>{t("heroHeadline.veterans")}</BrushUnderline>{" "}
            {t("heroHeadline.through")}{" "}
            <span className="text-primary">
              {t("heroHeadline.purposefulWork")}
            </span>
          </h1>

          <p className="font-open-sans text-gray-600 mb-7 max-w-[46ch] mx-auto xl:mx-0 text-base md:text-lg leading-relaxed">
            {t("heroBody")}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 w-full xl:w-auto justify-center xl:justify-start">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 bg-primary text-white font-semibold rounded-full py-3.5 px-8 min-h-[52px] transition-colors shadow-sm hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 w-full sm:w-auto text-center group no-underline whitespace-nowrap"
            >
              {tCommon("getStarted")}
              <HiOutlineArrowRight
                className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45"
                aria-hidden="true"
              />
            </Link>
            {/* Somewhere to go for the visitor who wants to look before
                committing to an account. */}
            <Link
              href="/jobs"
              className="inline-flex items-center justify-center gap-2 bg-white text-gray-800 font-semibold rounded-full py-3.5 px-8 min-h-[52px] border border-gray-300 transition-colors hover:bg-gray-50 hover:border-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 w-full sm:w-auto text-center no-underline whitespace-nowrap"
            >
              {tCommon("browseJobs")}
            </Link>
          </div>

          {/* What's on offer, stated rather than decorated. Pills and ticks
              turn four plain words into four boxed UI objects competing with
              the CTAs; a tracked line reads as a caption and lets the buttons
              stay the loudest thing in the column. */}
          <div className="mt-8 max-w-lg mx-auto xl:mx-0">
            <p className="meta-list flex flex-wrap items-center justify-center xl:justify-start gap-y-1 text-[0.8125rem] font-semibold uppercase tracking-[0.08em] text-gray-500">
              {workTypes.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </p>
          </div>

          {/* Employers lead in behind job seekers rather than being stranded.
              No counts here until the numbers are worth stating.

              NextLink, not the locale-aware Link: the job builder is in the
              dashboard, which sits outside the locale segment. */}
          <div className="mt-5">
            <NextLink
              href="/dashboard/post-job"
              className="inline-flex items-center min-h-[44px] text-sm font-semibold text-gray-600 hover:text-primary transition-colors no-underline"
            >
              {t("heroEmployerCta")}
            </NextLink>
          </div>
        </div>

        {/* Right, the rotating image column, the hero's one client leaf */}
        <HeroCarousel />
      </div>
    </header>
  );
};
