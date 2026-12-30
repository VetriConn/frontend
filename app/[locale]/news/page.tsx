import {
  HiOutlineArrowRight,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineNewspaper,
} from "react-icons/hi2";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/params";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import Eyebrow from "@/components/ui/Eyebrow";
import BrushUnderline from "@/components/ui/BrushUnderline";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";
import { getNews, type NewsPage as NewsPageResult } from "@/lib/api/news";
import { NEWS_CATEGORIES, type NewsCategory, type NewsItem } from "@/types/news";
import { NEWS_CATEGORY_KEYS } from "@/lib/news-fields";
import { localeTags } from "@/i18n/routing";

const PAGE_SIZE = 12;

/**
 * The zone the publication date is read in.
 *
 * A release timestamped 02:00 UTC is the evening before in every Canadian
 * zone, so an unpinned formatter would print whichever day the rendering
 * machine happened to be in: Eastern on one deploy, UTC on the next. Pinned
 * to Eastern because that is the day the department itself dated the release,
 * which is the date a reader comparing this list against canada.ca will see.
 *
 * Unlike an event, a news item has no zone of its own to read: nothing about
 * a press release happens at an hour. Only the date is shown, for the same
 * reason.
 */
const PUBLISHED_TIME_ZONE = "America/Toronto";

/**
 * Narrowing the query string.
 *
 * Anything can arrive in a URL, and an unrecognised value sent on to the API
 * comes back a 400, which this page would render as "headlines could not be
 * loaded" for what is really a typo in a link. The topic is dropped unless it
 * is one of the three values the API's own enum accepts.
 */
function asCategory(value?: string): NewsCategory | undefined {
  return NEWS_CATEGORIES.find((candidate) => candidate === value);
}

/** The publication date, in the reader's language. */
function formatPublished(iso: string, locale: string): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone: PUBLISHED_TIME_ZONE,
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(instant);
}

/**
 * Link back to this page with the topic preserved. Page 1 keeps a clean URL.
 *
 * Locale-free on purpose: these strings go to the locale-aware Link from
 * @/i18n/navigation, which adds the /en or /fr prefix itself.
 */
function pageHref(page: number, category?: NewsCategory): string {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/news?${query}` : "/news";
}

// ── Headline ─────────────────────────────────────────────────────────────────

/**
 * One headline, its excerpt, its publisher, and a link to the article.
 *
 * The card is not itself a link, which is the one structural difference from
 * the event cards. An event card wraps everything in a link to a page of ours;
 * a headline links OUT, to the department's own release, and there is no page
 * of ours to go to. The full article is never stored
 * (../backend/docs/events-and-news/06-rules-and-traps.txt rule 1) and no
 * reader view is built on top of what is: Canada.ca allows reproduction with
 * attribution and a link, so the publisher is named beside every headline and
 * the headline is the link.
 *
 * `lang="en"` is the part that earns its place.
 *
 * The feeds are the English Canada.ca endpoints. Canada.ca publishes the same
 * releases in French, the scraper does not fetch them yet, and items carry no
 * language field at all, so on /fr/news a reader gets French furniture around
 * English headlines. A screen reader set to French would otherwise read those
 * headlines with French phonetics, which is somewhere between comic and
 * unintelligible. Marked up, the same reader hears the page in French and the
 * headlines in an English voice, which is the truth about what they are.
 *
 * It goes on the title and the excerpt, the two pieces of text that come from
 * the feed, and NOT on the link, whose subtree also holds the "opens in a new
 * tab" suffix in the page's own language. It is a suffix rather than an
 * aria-label precisely because an aria-label is one flat string: it would
 * replace the headline and take its language marking with it.
 */
function Headline({
  item,
  categoryLabel,
  publishedLabel,
  newTabLabel,
}: {
  item: NewsItem;
  categoryLabel: string;
  /** Already formatted and already translated: "Published 3 March 2027". */
  publishedLabel: string;
  newTabLabel: string;
}) {
  return (
    <article className={`${PANEL_SURFACE} group p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
          {categoryLabel}
        </span>
      </div>

      <h3 className="font-semibold text-lg text-gray-900 mb-2">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          // Tells a machine that the destination is in English, which is as
          // true of the page at the other end as it is of the headline.
          hrefLang="en"
          className="inline-flex items-start gap-1.5 no-underline text-gray-900 group-hover:text-primary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 rounded"
        >
          <span lang="en">{item.title}</span>
          <HiOutlineArrowTopRightOnSquare
            className="w-4 h-4 shrink-0 mt-1.5 text-gray-400 group-hover:text-primary"
            aria-hidden="true"
          />
          <span className="sr-only"> {newTabLabel}</span>
        </a>
      </h3>

      {item.excerpt && (
        <p lang="en" className="text-sm text-gray-600 mb-3">
          {item.excerpt}
        </p>
      )}

      {/* The attribution. Shown on every item, not only on hover or behind a
          click, because crediting the department is the condition the licence
          attaches to showing any of this at all. */}
      <p className="text-sm text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-medium text-gray-600">{item.publisher}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={item.published_at}>{publishedLabel}</time>
      </p>
    </article>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default async function NewsPage({
  params: routeParams,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; page?: string }>;
}) {
  const locale = await resolveLocale(routeParams);
  setRequestLocale(locale);

  const t = await getTranslations("News");
  const tCommon = await getTranslations("Common");

  const query = await searchParams;
  const category = asCategory(query.category);
  const page = Math.max(1, Number(query.page) || 1);

  let result: NewsPageResult = { news: [] };
  let fetchFailed = false;
  try {
    result = await getNews({ page, limit: PAGE_SIZE, category });
  } catch {
    // A list page says so in the page rather than throwing to the error
    // boundary: the header, the topics and the footer are still useful.
    fetchFailed = true;
  }

  const tag = localeTags[locale];
  const news = result.news;
  const totalItems = result.pagination?.totalItems ?? news.length;
  const totalPages = result.pagination?.totalPages ?? 1;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>

      <section className="px-[5%] md:px-6 py-10 bg-white mobile:py-6">
        <div className="max-w-5xl mx-auto">
          <Eyebrow className="mb-1.5">{t("heroEyebrow")}</Eyebrow>
          <h1 className="heading-1 mb-4 mobile:mb-3">
            {t("heroHeadlineLead")}{" "}
            <BrushUnderline>{t("heroHeadlineUnderline")}</BrushUnderline>
          </h1>
          <p className="body-text text-base mobile:text-sm max-w-2xl">
            {t("heroBody")}
          </p>
        </div>
      </section>

      <main
        id="main-content"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 scroll-mt-24"
      >
        {/*
          The provenance note, in the reader's own language.

          On /fr/news it is also the honest answer to the question the page
          raises by existing: why are these headlines in English? Saying so
          plainly beats the alternatives, which are hiding the section from
          French readers or letting them wonder whether the site is broken.
        */}
        <p className="mb-8 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
          {t("sourceNote")}
        </p>

        <div className="mb-6">
          <h2 className="heading-2">
            {t("heading")}
            <span className="text-primary">.</span>
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {/* An ICU plural rather than a ternary: French treats zero as
                singular and agrees the noun with it, so the branches belong
                in the catalogue. */}
            {fetchFailed
              ? t("loadFailed")
              : t("newsCount", { count: totalItems })}
          </p>
        </div>

        {/*
          The topic filter is a row of links, not a dropdown.

          Three topics and an "all" do not need a listbox, and plain links mean
          the whole page stays a server component with no client JavaScript on
          it at all: filtering, paging, sharing and the back button are the
          browser's own, and a reader with scripts off gets every one of them.
          The events list needed CustomDropdown because it has five filters
          including a province; this has one, with four values.
        */}
        <nav aria-label={t("filterCategory")} className="mb-8">
          <ul className="flex flex-wrap gap-2 list-none p-0 m-0">
            {[undefined, ...NEWS_CATEGORIES].map((candidate) => {
              const active = candidate === category;
              return (
                <li key={candidate ?? "all"}>
                  <Link
                    href={pageHref(1, candidate)}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex items-center min-h-[44px] px-4 rounded-full border text-sm font-semibold no-underline transition-colors ${
                      active
                        ? "border-primary bg-primary text-white"
                        : "border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary"
                    }`}
                  >
                    {candidate
                      ? t(NEWS_CATEGORY_KEYS[candidate])
                      : t("filterAll")}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {news.length > 0 && (
          <div
            className="flex flex-col gap-4"
            role="list"
            aria-label={t("listAriaLabel")}
          >
            {news.map((item) => (
              <div key={item._id} role="listitem">
                <Headline
                  item={item}
                  categoryLabel={t(NEWS_CATEGORY_KEYS[item.category])}
                  publishedLabel={t("publishedOn", {
                    date: formatPublished(item.published_at, tag),
                  })}
                  newTabLabel={t("opensInNewTab")}
                />
              </div>
            ))}
          </div>
        )}

        {news.length === 0 && (
          <div className="text-center py-16">
            <HiOutlineNewspaper
              className="w-16 h-16 text-gray-300 mx-auto mb-4"
              aria-hidden="true"
            />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              {fetchFailed
                ? t("loadFailed")
                : category
                  ? t("emptyNoMatch")
                  : t("emptyNone")}
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              {fetchFailed
                ? t("loadFailedBody")
                : category
                  ? t("emptyNoMatchBody")
                  : t("emptyNoneBody")}
            </p>
            {category && !fetchFailed && (
              <Link
                href="/news"
                className="inline-flex items-center gap-2 mt-6 text-primary font-semibold hover:text-primary-hover transition-colors"
              >
                {t("browseAll")}
                <HiOutlineArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}

        {/* Plain links, so back and forward, sharing and crawlers all work. */}
        {totalPages > 1 && (
          <nav
            aria-label={t("paginationAriaLabel")}
            className="mt-10 flex items-center justify-between gap-4"
          >
            {page > 1 ? (
              <Link
                href={`${pageHref(page - 1, category)}#main-content`}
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
                href={`${pageHref(page + 1, category)}#main-content`}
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

        <div className={`${PANEL_SURFACE} mt-12 p-8 sm:p-10 text-center`}>
          <h3 className="heading-3 mb-3">{t("ctaHeading")}</h3>
          <p className="text-gray-600 max-w-lg mx-auto mb-6">{t("ctaBody")}</p>
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3.5 px-10 rounded-full transition-all shadow-sm group no-underline"
          >
            {tCommon("browseJobs")}
            <HiOutlineArrowRight
              className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45"
              aria-hidden="true"
            />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
