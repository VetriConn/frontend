import BrushUnderline from "@/components/ui/BrushUnderline";
import Eyebrow from "@/components/ui/Eyebrow";
import Image from "next/image";
import {
  HiOutlineBriefcase,
  HiOutlineMapPin,
  HiOutlineBuildingOffice2,
  HiOutlineCurrencyDollar,
  HiOutlineAcademicCap,
  HiOutlineArrowRight,
  HiOutlineMagnifyingGlass,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
} from "react-icons/hi2";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import DottedBox from "@/public/images/dotted_box.svg";
import { getJobs, type JobsPage } from "@/lib/api/jobs";
import { mapJobsResponse } from "@/lib/job-mapper";
import { Job } from "@/types/job";
import {
  JOB_TAG_CLASS,
  isVolunteerRole,
  localizedJobSalary,
  splitDescriptionParts,
} from "@/lib/job-display";
import { localizedFieldLabel } from "@/lib/job-fields";
import { localizedJobChipLabels } from "@/lib/job-chips";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";
import { CARD_META_ICON } from "@/components/ui/cardStyles";
import { lastPageWhenPastEnd, parsePageParam } from "@/lib/list-pagination";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/params";

const PAGE_SIZE = 20;

// ── Helpers ──────────────────────────────────────────────────────────

// What the card previews — the most concrete thing available about the role.
// Real tasks tell a seeker what the job is; requirements are the next best
// signal; the synthesized overview is the last resort. The old card always
// showed the overview ("Permanent, full-time position…"), which only repeated
// the chips.
function cardPreview(job: Job): string {
  const source =
    job.responsibilities.length > 0
      ? job.responsibilities
      : job.qualifications.length > 0
        ? job.qualifications
        : splitDescriptionParts(job.summary);
  return source.slice(0, 3).join(" · ");
}

// Link back to this page with the query preserved. Page 1 keeps a clean URL.
// Deliberately locale-free: these strings are handed to the locale-aware
// Link from @/i18n/navigation, which adds the /en or /fr prefix. Building the
// prefix in here would double it.
/** The pay filter, as the backend takes it. Undefined means both kinds. */
type VolunteerFilter = "true" | "false" | undefined;

// One builder for every link that lands back on the board, so the search
// term, the pay filter and the page number cannot be carried by one link and
// quietly dropped by another.
function jobsHref(options: {
  page?: number;
  q?: string;
  volunteer?: VolunteerFilter;
}): string {
  const params = new URLSearchParams();
  if (options.q) params.set("q", options.q);
  if (options.volunteer) params.set("volunteer", options.volunteer);
  if (options.page && options.page > 1) {
    params.set("page", String(options.page));
  }
  const qs = params.toString();
  return qs ? `/jobs?${qs}` : "/jobs";
}

/**
 * The pay filter's three states, in the order they are shown. Each is a
 * separate URL rather than a control that needs JavaScript, for the same
 * reason the search is a plain GET form.
 */
const PAY_FILTERS = [
  { value: undefined, labelKey: "payFilterAll" },
  { value: "false", labelKey: "payFilterPaid" },
  { value: "true", labelKey: "payFilterVolunteer" },
] as const;

// ── Job Card ─────────────────────────────────────────────────────────

/**
 * One fact in the card's meta row: an icon and the value beside it.
 *
 * The value is whatever an employer typed or a feed supplied, so it may break
 * inside a word. A company or a place written as one long word (a slash-joined
 * name, a hyphenated town) otherwise runs past the edge of the card on a
 * phone, and takes the page sideways with it.
 */
const META_ITEM = "inline-flex items-center gap-2 wrap-anywhere";

/**
 * The icon in that row. CARD_META_ICON is what keeps it square: without its
 * shrink-0 a long value beside the icon squeezed it into an oval. From md
 * this card runs its icons a step larger than the shared token.
 */
const META_ICON = `${CARD_META_ICON} md:w-5 md:h-5`;

// A plain link, rendered on the server: the whole card is crawlable and
// keyboard-operable with zero client JS (the old version was a div with a
// click handler, which also kept every job out of the page HTML).
function JobCard({
  job,
  cardAriaLabel,
  locationFallback,
  volunteerLabel,
  salary,
  experience,
  chips,
}: {
  job: Job;
  /** Already interpolated by the caller, which holds the translator. */
  cardAriaLabel: string;
  locationFallback: string;
  /** Shown when the role is unpaid. The caller holds the translator. */
  volunteerLabel: string;
  /**
   * The pay figure, already in the reader's language, or null when the
   * listing states none. The salary rules live in lib/job-display so every
   * surface prints the same line; an unpaid role has no figure, and says so
   * with the badge below.
   */
  salary: string | null;
  /**
   * The experience level and the chips, already in the reader's language.
   * Both are names from the job vocabularies, so they come through the
   * catalogue like every other word on the card: the caller holds that
   * translator too. Null when the listing does not state a level.
   */
  experience: string | null;
  chips: string[];
}) {
  const preview = cardPreview(job);

  return (
    <Link
      href={`/jobs/${job.id}`}
      className="block no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 rounded-xl"
      aria-label={cardAriaLabel}
    >
      <article className={`${PANEL_SURFACE} group p-5 sm:p-6 transition-shadow hover:shadow-md h-full`}>
        {/* Title. Held to three lines, and free to break inside a word: a
            role can be 200 characters, and one typed as a single slash-joined
            word ran out of the card. Only the painting is cut. The link's
            aria-label carries the whole role, and the job's own page prints
            it in full. */}
        <h3 className="font-semibold text-lg text-gray-900 mb-2 group-hover:text-primary transition-colors line-clamp-3 wrap-anywhere">
          {job.role}
        </h3>

        {/* Meta row */}
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-500 mb-3">
          <span className={META_ITEM}>
            <HiOutlineBuildingOffice2 className={META_ICON} aria-hidden="true" />
            {job.company_name}
          </span>
          <span className={META_ITEM}>
            <HiOutlineMapPin className={META_ICON} aria-hidden="true" />
            {job.location || locationFallback}
          </span>
          {salary && (
            <span className={META_ITEM}>
              <HiOutlineCurrencyDollar
                className={META_ICON}
                aria-hidden="true"
              />
              {salary}
            </span>
          )}
          {experience && (
            <span className={META_ITEM}>
              <HiOutlineAcademicCap className={META_ICON} aria-hidden="true" />
              {experience}
            </span>
          )}
        </div>

        {/* Unpaid roles sit on the same board as paid ones, so the card has to
            say so where it cannot be missed. Nobody should reach an
            application form and only there discover the role pays nothing. */}
        {isVolunteerRole(job) && (
          <p className="mt-2.5 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            {volunteerLabel}
          </p>
        )}

        {/* Preview — what the role actually involves, when the listing states it */}
        {preview && (
          <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
            {preview}
          </p>
        )}

        {/* Chips come from the category/type/arrangement columns, not tags, so
            gate on what actually renders - a job with a type but no category
            has empty tags yet still has chips. */}
        {chips.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {chips.slice(0, 3).map((chip) => (
              <span key={chip} className={JOB_TAG_CLASS}>
                {chip}
              </span>
            ))}
          </div>
        )}
      </article>
    </Link>
  );
}

// ── Page ─────────────────────────────────────────────────────────────

// Server-rendered: the job list is in the HTML (this is the SEO- and
// traffic-critical page), search is a plain GET form, and pagination is plain
// links — all of it works before a byte of JavaScript loads.
export default async function JobsPage({
  params: routeParams,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string; volunteer?: string }>;
}) {
  const locale = await resolveLocale(routeParams);
  setRequestLocale(locale);

  const t = await getTranslations("Jobs");
  const tCommon = await getTranslations("Common");
  // The job vocabularies: experience level, industry, job type, arrangement.
  const tField = await getTranslations("JobFields");
  // Pay figures are grouped and punctuated the way the reader's language does.
  const format = await getFormatter();

  const params = await searchParams;
  const q = params.q?.trim() || undefined;
  const page = parsePageParam(params.page);
  // Only the two values the backend accepts. Anything else is read as no
  // filter rather than forwarded, so a hand-edited URL cannot turn a public
  // page into a 400.
  const volunteer: VolunteerFilter =
    params.volunteer === "true" || params.volunteer === "false"
      ? params.volunteer
      : undefined;

  let result: JobsPage = { jobs: [] };
  let fetchFailed = false;
  try {
    result = await getJobs({ page, limit: PAGE_SIZE, search: q, volunteer });
  } catch {
    fetchFailed = true;
  }

  const jobs = result.jobs.map(mapJobsResponse);
  const totalItems = result.pagination?.totalItems ?? jobs.length;
  const totalPages = result.pagination?.totalPages ?? 1;
  const searchingMore = result.searchingMore === true;

  // A page number past the end, from an old bookmark or a search result that
  // outlived the listings it pointed at, goes to the last page that has any.
  // It used to render "No jobs available right now" under a count that said
  // otherwise, beside "Page 99 of 2". Scraped listings are pruned after
  // fourteen days, so the board's last page moves all the time.
  const lastPage = lastPageWhenPastEnd(page, totalItems, totalPages);
  if (lastPage !== null) {
    redirect({ href: jobsHref({ page: lastPage, q, volunteer }), locale });
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Public site header */}
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>

      {/* Hero banner */}
      <section className="px-[5%] md:px-6 py-4 pb-16 bg-white relative overflow-hidden mobile:px-[5%] mobile:py-1.5 mobile:pb-8">
        {/* Decorative dots */}
        <div
          className="absolute top-10 left-[8%] w-3 h-3 rounded-full bg-amber-400 opacity-70"
          aria-hidden="true"
        />
        <div
          className="absolute top-28 left-[3%] w-2 h-2 rounded-full bg-primary opacity-50"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-20 left-[12%] w-2.5 h-2.5 rounded-full bg-primary opacity-40"
          aria-hidden="true"
        />
        <div
          className="absolute top-16 right-[5%] w-2 h-2 rounded-full bg-amber-400 opacity-50"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-12 right-[8%] w-3 h-3 rounded-full bg-primary opacity-50"
          aria-hidden="true"
        />
        <div
          className="absolute top-[50%] right-[2%] w-2 h-2 rounded-full bg-pink-400 opacity-40"
          aria-hidden="true"
        />

        {/* Anchored to the section at a positive offset — hanging it off the
            copy column at -left-40 clipped it against overflow-hidden, the
            same bug fixed in the home hero. */}
        <DottedBox
          className="absolute top-6 left-6 lg:left-10 z-0 w-24 lg:w-28 h-auto pointer-events-none hidden md:block"
          aria-hidden="true"
        />

        <div className="flex items-center justify-between gap-8 relative max-w-[1600px] mx-auto p-8 md:px-10 lg:px-14 mobile:flex-col mobile:text-center mobile:gap-6 mobile:mt-4 mobile:p-4 mobile:pt-8">
          {/* Left — Text content */}
          <div className="flex-[0_0_45%] max-w-lg relative mobile:flex-none mobile:w-full mobile:mx-auto mobile:max-w-full">
            <h1 className="heading-1 mb-6 mobile:mb-4">
              {t("heroHeadlineLead")}{" "}
              <BrushUnderline>{t("heroHeadlineUnderline")}</BrushUnderline>{" "}
              {t("heroHeadlineFor")}{" "}
              <span className="text-primary">
                {t("heroHeadlineHighlight")}
              </span>
            </h1>
            <p className="body-text text-base mobile:text-sm mb-2 max-w-[80%] mobile:mb-2 mobile:max-w-full">
              {t("heroBody")}
            </p>

            {/* CTA + pins row */}
            <div className="flex flex-wrap items-center gap-5 mt-4 mobile:justify-center">
              <a
                href="#main-content"
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3.5 px-8 min-h-[52px] rounded-full transition-colors shadow-sm group no-underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
              >
                {tCommon("browseJobs")}
                <HiOutlineArrowRight className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45" aria-hidden="true" />
              </a>

            </div>
          </div>

          {/* Right — Image collage */}
          <div className="relative flex-[0_0_auto] w-2xl max-w-2xl h-[455px] mobile:flex-none mobile:w-full mobile:max-w-full mobile:h-80">
            {/* Dotted box decoration behind images */}
            <DottedBox
              className="absolute -bottom-8 -right-20 z-[3] w-28 h-auto pointer-events-none"
              aria-hidden="true"
            />

            {/* Maple leaf watermark */}
            <div
              className="absolute bottom-2 right-2 w-28 h-28 rounded-lg bg-[url('/favicon.svg')] bg-no-repeat bg-center bg-contain z-[1] opacity-80 mobile:hidden"
              aria-hidden="true"
            />

            {/* Image 1 — top-left, tilted left. The only tile with priority:
                these are decorative collage tiles, and preloading two of them
                competed with the page's real LCP content for bandwidth. */}
            <div className="absolute left-0 top-0 w-[48%] h-[55%] -rotate-3 rounded-2xl overflow-hidden shadow-lg z-[3]">
              <Image
                src="/images/jobs_hero.jpg"
                alt={t("heroAlt1")}
                fill
                className="object-cover w-full h-auto"
                sizes="(max-width: 66.25em) 50vw, 25vw"
                priority
                style={{ aspectRatio: "4/3" }}
              />
            </div>

            {/* Image 2 — top-right, tilted right */}
            <div className="absolute right-0 top-2 w-[48%] h-[55%] rotate-3 rounded-2xl overflow-hidden shadow-lg z-[4]">
              <Image
                src="/images/jobs_hero2.jpg"
                alt={t("heroAlt2")}
                fill
                className="object-cover w-full h-auto"
                sizes="(max-width: 66.25em) 50vw, 25vw"
                style={{ aspectRatio: "4/3" }}
              />
            </div>

            {/* Image 3 — bottom-center, tilted slightly */}
            <div className="absolute left-[15%] bottom-0 w-[52%] h-[50%] rotate-2 rounded-2xl overflow-hidden shadow-lg z-[5]">
              <Image
                src="/images/jobs_hero3.jpg"
                alt={t("heroAlt3")}
                fill
                className="object-cover w-full h-auto"
                sizes="(max-width: 66.25em) 80vw, 30vw"
                loading="lazy"
                style={{ aspectRatio: "4/3" }}
              />
            </div>

            {/* Decorative accents near images */}
            <div
              className="absolute -right-3 top-[45%] w-4 h-4 rounded-full bg-amber-400 z-[6]"
              aria-hidden="true"
            />
            <div
              className="absolute left-[45%] bottom-[42%] w-3 h-3 rounded-full bg-primary z-[6]"
              aria-hidden="true"
            />
            <div
              className="absolute -left-4 top-[35%] w-2.5 h-2.5 rounded-full bg-pink-400 opacity-60 z-[6]"
              aria-hidden="true"
            />
            <div
              className="absolute right-[20%] -top-3 w-2 h-2 rounded-full bg-primary opacity-50 z-[6]"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Job listings */}
      {/* One id serves both the skip link and the in-page "Browse jobs" /
          pagination anchors. */}
      <main
        id="main-content"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 scroll-mt-24"
      >
        <div className="mb-8">
          <Eyebrow className="mb-1.5">{t("openRolesEyebrow")}</Eyebrow>
          <h2 className="heading-2">
            {q ? t("resultsFor", { query: q }) : t("recentlyPosted")}
            <span className="text-primary">.</span>
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {/* The count goes through an ICU plural rather than a ternary on
                === 1. English has two forms, but French treats zero as
                singular and agrees the adjective with the noun, so the
                branches have to live in the catalogue. */}
            {fetchFailed
              ? t("loadFailedShort")
              : t("opportunityCount", { count: totalItems })}
          </p>
        </div>

        {/* Search — a plain GET form, so it works without JavaScript and the
            resulting URL is shareable and crawlable. */}
        {/* The action keeps the locale prefix: a plain GET form posts to a
            literal path, and "/jobs" would bounce a French reader through a
            redirect back into whichever locale their cookie says. */}
        <form
          action={`/${locale}/jobs`}
          method="get"
          role="search"
          className="mb-8 flex gap-3 mobile:flex-col"
        >
          <div className="relative flex-1">
            <HiOutlineMagnifyingGlass
              className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchAriaLabel")}
              className="w-full min-h-[52px] pl-11 pr-4 text-base bg-white border border-gray-200 rounded-full outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>
          {/* The form is a GET, so whatever is not in it is dropped from the
              resulting URL. Without this, searching would silently clear the
              pay filter. */}
          {volunteer && (
            <input type="hidden" name="volunteer" value={volunteer} />
          )}
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3 px-8 min-h-[52px] rounded-full transition-colors shadow-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
          >
            {t("searchSubmit")}
          </button>
        </form>

        {/* Pay filter. Plain links, like the language switcher and the
            pagination: each state is its own shareable, crawlable URL and
            none of it needs JavaScript. Switching filter drops the page
            number, because page 7 of the whole board is rarely page 7 of the
            volunteer roles. */}
        <nav
          aria-label={t("payFilterAriaLabel")}
          className="-mt-4 mb-8 flex flex-wrap items-center gap-2"
        >
          {PAY_FILTERS.map((filter) => {
            const isActive = volunteer === filter.value;
            return (
              <Link
                key={filter.labelKey}
                href={jobsHref({ q, volunteer: filter.value })}
                aria-current={isActive ? "true" : undefined}
                className={
                  isActive
                    ? "inline-flex items-center min-h-[44px] px-5 rounded-full bg-primary text-white text-sm font-semibold no-underline"
                    : "inline-flex items-center min-h-[44px] px-5 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-700 no-underline hover:border-primary hover:text-primary transition-colors"
                }
              >
                {t(filter.labelKey)}
              </Link>
            );
          })}
        </nav>

        {/* The board is thin for this query and the scraper is fetching more
            from the source in the background. */}
        {searchingMore && (
          <p className="text-sm text-gray-500 -mt-4 mb-6" role="status">
            {t("searchingMore")}
          </p>
        )}

        {/* Job grid */}
        {jobs.length > 0 && (
          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6"
            role="list"
            aria-label={t("listAriaLabel")}
          >
            {jobs.map((job) => (
              <div key={job.id} role="listitem">
                <JobCard
                  job={job}
                  cardAriaLabel={t("cardAriaLabel", {
                    role: job.role,
                    company: job.company_name,
                  })}
                  locationFallback={t("locationFallback")}
                  volunteerLabel={t("volunteerBadge")}
                  salary={localizedJobSalary(t, format.number, job, "full")}
                  experience={localizedFieldLabel(
                    tField,
                    "experienceLevel",
                    job.experience_level,
                  )}
                  chips={localizedJobChipLabels(tField, job)}
                />
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {jobs.length === 0 && (
          <div className="text-center py-16">
            <HiOutlineBriefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              {fetchFailed
                ? t("emptyLoadFailed")
                : q
                  ? t("emptyNoMatch", { query: q })
                  : t("emptyNone")}
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              {fetchFailed
                ? t("emptyLoadFailedBody")
                : q
                  ? t("emptyNoMatchBody")
                  : t("emptyNoneBody")}
            </p>
            {q && !fetchFailed && (
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 mt-6 text-primary font-semibold hover:text-primary-hover transition-colors"
              >
                {t("browseAll")}
                <HiOutlineArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}

        {/* Pagination — plain links so back/forward, sharing, and crawlers all
            work. Buttons are 52px targets to match the rest of the site. */}
        {totalPages > 1 && (
          <nav
            aria-label={t("paginationAriaLabel")}
            className="mt-10 flex items-center justify-between gap-4"
          >
            {page > 1 ? (
              <Link
                href={`${jobsHref({ page: page - 1, q, volunteer })}#main-content`}
                className="inline-flex items-center gap-2 min-h-[52px] px-6 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:border-primary hover:text-primary transition-colors no-underline"
              >
                <HiOutlineChevronLeft className="w-4 h-4" aria-hidden="true" />
                {t("previous")}
              </Link>
            ) : (
              <span aria-hidden="true" />
            )}
            <p className="text-sm text-gray-500">
              {t("pageOf", { page, total: totalPages })}
            </p>
            {page < totalPages ? (
              <Link
                href={`${jobsHref({ page: page + 1, q, volunteer })}#main-content`}
                className="inline-flex items-center gap-2 min-h-[52px] px-6 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:border-primary hover:text-primary transition-colors no-underline"
              >
                {t("next")}
                <HiOutlineChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <span aria-hidden="true" />
            )}
          </nav>
        )}

        {/* CTA banner */}
        <div className={`${PANEL_SURFACE} mt-12 p-8 sm:p-10 text-center`}>
          <h3 className="heading-3 mb-3">{t("ctaHeading")}</h3>
          <p className="text-gray-600 max-w-lg mx-auto mb-6">
            {t("ctaBody")}
          </p>
          <div className="flex flex-col items-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3.5 px-10 rounded-full transition-all shadow-sm group"
            >
              {tCommon("getStarted")}
              <HiOutlineArrowRight className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45" aria-hidden="true" />
            </Link>
            <p className="text-sm font-medium text-gray-500">
              {t("alreadyHaveAccount")}{" "}
              <Link
                href="/signin"
                className="text-primary hover:text-primary-hover transition-all font-semibold group inline-flex items-center gap-1"
              >
                {tCommon("signIn")}
                <HiOutlineArrowRight className="w-3 h-3 md:w-4 md:h-4 transition-transform group-hover:-rotate-45" aria-hidden="true" />
              </Link>
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
