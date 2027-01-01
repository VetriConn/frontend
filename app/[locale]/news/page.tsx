import clsx from "clsx";
import {
  HiOutlineArrowRight,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineBuildingLibrary,
  HiOutlineCalendarDays,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineLanguage,
  HiOutlineNewspaper,
} from "react-icons/hi2";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/params";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import ListHero from "@/components/ui/ListHero";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";
import {
  CARD_META_ICON,
  CARD_META_ITEM,
  CARD_META_LIST,
  CARD_SURFACE,
  CARD_TITLE,
} from "@/components/ui/cardStyles";
import { getNews, type NewsPage as NewsPageResult } from "@/lib/api/news";
import { NEWS_CATEGORIES, type NewsCategory, type NewsItem } from "@/types/news";
import {
  HEADLINE_LANGUAGE,
  NEWS_CATEGORY_KEYS,
  formatPublished,
} from "@/lib/news-fields";
import { localeTags } from "@/i18n/routing";
import { lastPageWhenPastEnd, parsePageParam } from "@/lib/list-pagination";

const PAGE_SIZE = 12;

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
 * One headline, who published it, when, and its excerpt.
 *
 * The same anatomy as a job results card, on the same tokens (components/ui/
 * cardStyles: the surface, the title and the facts row): title, then a row
 * of labelled facts, then the body text. The row's icons are CARD_META_ICON,
 * the size the recommended-job cards use; the job results card sizes its own
 * a step larger from md, so the two rows match in shape and not to the pixel. That is what makes this
 * list read as part of the site that the job board is part of, and it puts
 * the publisher directly under the headline, where the
 * licence wants it: Canada.ca allows reproduction with attribution and a
 * link, so the department is named on every item and the headline is the
 * link (../backend/docs/events-and-news/03-decisions.txt D10).
 *
 * The headline links OUT, to the department's own release. The full article
 * is never stored and no reader view is built on what is. The link's
 * `after:` overlay stretches it across the card, so the whole card answers a
 * click the way its hover state says it will, while the link's accessible
 * name stays what it should be: the headline, and that it opens a new tab.
 * The cost is deliberate: text under the overlay cannot be selected by
 * dragging inside the card, the same trade the job cards make.
 *
 * The focus ring is drawn on that overlay and only for :focus-visible. The
 * card token for this (CARD_FOCUS_WITHIN) matches any focus, which is right
 * where a card's link navigates away. This one opens a new tab, so a mouse
 * click would leave the list with a ringed card waiting when the reader came
 * back, and globals.css is explicit that mouse focus stays quiet.
 *
 * The language marking is the part that earns its place.
 *
 * On /fr/news a reader gets French furniture around English headlines. A
 * screen reader set to French would read those headlines with French
 * phonetics, which is somewhere between comic and unintelligible. Marked up,
 * the same reader hears the page in French and the headlines in an English
 * voice, which is the truth about what they are.
 *
 * It goes on the title, the excerpt and the publisher's name, the three
 * pieces of text that come from the feed, and NOT on the link, whose subtree
 * also holds the "opens in a new tab" suffix in the page's own language. It is a suffix rather than an
 * aria-label precisely because an aria-label is one flat string: it would
 * replace the headline and take its language marking with it.
 */
function Headline({
  item,
  publishedDate,
  publishedByLabel,
  publishedOnLabel,
  newTabLabel,
}: {
  item: NewsItem;
  /** Already formatted for the reader's locale: "March 3, 2027". */
  publishedDate: string;
  publishedByLabel: string;
  publishedOnLabel: string;
  newTabLabel: string;
}) {
  /*
    The last word and the icon travel together, as one inline-flex box. An
    inline SVG is an atomic inline and CSS keeps a wrap opportunity on both
    sides of one, even beside a no-break space, so left loose the icon could
    end up alone on a line of its own. Before any of this, a flex layout on
    the whole heading pinned it to the card's far edge on any headline that
    wrapped.

    It was white-space: nowrap, for last words up to 24 characters. A pair
    held that way cannot break at all, so a long final word hung out of a
    phone-width card once the reader chose larger text, and no character
    count is safe when letters differ in width. The box is capped at the
    heading's width instead (max-w-full), and inside it the word is free to
    break like the rest of the headline while the icon stays level with the
    word's last line.
  */
  const cut = item.title.lastIndexOf(" ");
  const lastWord = item.title.slice(cut + 1);

  return (
    <article className={clsx(CARD_SURFACE, "group relative p-4 md:p-6")}>
      {/* Never clamped: the headline is the content here, and real ones run
          past 220 characters. It may break inside a word, though, so one
          long unspaced token cannot run out of the card. */}
      <h3 className={clsx(CARD_TITLE, "text-lg md:text-xl wrap-anywhere")}>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          // Tells a machine that the destination is in English, which is as
          // true of the page at the other end as it is of the headline.
          hrefLang={HEADLINE_LANGUAGE}
          // outline-hidden, not outline-none: it keeps a transparent outline
          // that forced-colors mode repaints, where the ring (a box-shadow)
          // is removed and would otherwise leave keyboard focus invisible.
          className="no-underline text-current transition-colors group-hover:text-primary focus:outline-hidden after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-primary focus-visible:after:ring-offset-2"
        >
          <span lang={HEADLINE_LANGUAGE}>
            {item.title.slice(0, cut + 1)}
            <span className="inline-flex max-w-full items-baseline-last">
              <span>{lastWord}</span>
              <HiOutlineArrowTopRightOnSquare
                className="shrink-0 ml-1.5 w-4 h-4 translate-y-[0.1em] text-gray-400 transition-colors group-hover:text-primary"
                aria-hidden="true"
              />
            </span>
          </span>
          <span className="sr-only"> {newTabLabel}</span>
        </a>
      </h3>

      {/* The attribution. On every item and directly under its headline, not
          on hover or behind a click, because crediting the department is the
          condition the licence attaches to showing any of this at all. */}
      <dl className={clsx(CARD_META_LIST, "mt-3")}>
        <div className={CARD_META_ITEM}>
          <dt className="sr-only">{publishedByLabel}</dt>
          <HiOutlineBuildingLibrary
            className={CARD_META_ICON}
            aria-hidden="true"
          />
          {/* The department's name arrives from the feed in English, like
              the headline, so it is marked the same way. Unmarked, a French
              screen reader would say "Veterans Affairs Canada" as French. */}
          <dd lang={HEADLINE_LANGUAGE}>{item.publisher}</dd>
        </div>
        {publishedDate && (
          <div className={CARD_META_ITEM}>
            <dt className="sr-only">{publishedOnLabel}</dt>
            <HiOutlineCalendarDays
              className={CARD_META_ICON}
              aria-hidden="true"
            />
            <dd>
              <time dateTime={item.published_at}>{publishedDate}</time>
            </dd>
          </div>
        )}
      </dl>

      {/* Capped at the hero's own measure. Uncapped, this ran some 150
          characters to the line across the card, which nobody reads. The
          space above it is its own, so a headline with no excerpt ends on
          its facts row with the card's padding and nothing extra.

          Held to four lines as well. The feed reader cuts an excerpt at 300
          characters, but that was the only thing bounding the card's height,
          and a display that depends on how a row was ingested is one changed
          constant away from a card 1,600px tall. */}
      {item.excerpt && (
        <p
          lang={HEADLINE_LANGUAGE}
          className="body-text max-w-2xl mt-3 line-clamp-4 wrap-anywhere"
        >
          {item.excerpt}
        </p>
      )}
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
  const page = parsePageParam(query.page);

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

  // A page number past the end, from an old bookmark or a search result that
  // outlived the headlines it listed, goes to the last page that has any. It
  // used to render "No headlines yet" under a count of 65 and "Page 99 of 6".
  const lastPage = lastPageWhenPastEnd(page, totalItems, totalPages);
  if (lastPage !== null) {
    redirect({ href: pageHref(lastPage, category), locale });
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>

      <ListHero
        eyebrow={t("heroEyebrow")}
        lead={t("heroHeadlineLead")}
        underline={t("heroHeadlineUnderline")}
        body={t("heroBody")}
      />

      <main
        id="main-content"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 scroll-mt-24"
      >
        {/*
          The list's heading and its filter share one row where there is room
          and stack where there is not. They used to be two full-width bands
          with a third above them, which put the first headline most of a
          screen down a page whose whole content is headlines.
        */}
        <div className="mb-8">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
            <div>
              <h2 className="heading-2">
                {t("heading")}
                <span className="text-primary">.</span>
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {/* An ICU plural rather than a ternary: French treats zero as
                    singular and agrees the noun with it, so the branches
                    belong in the catalogue. */}
                {fetchFailed
                  ? t("loadFailed")
                  : t("newsCount", { count: totalItems })}
              </p>
            </div>

            {/*
              The topic filter is a row of links, not a dropdown.

              Three topics and an "all" do not need a listbox, and plain links
              mean nothing in this page's own content is a client component
              (the shared Header and Footer are the only ones on it):
              filtering, paging, sharing and the back button are the
              browser's own, and a reader with scripts off gets every one of
              them. The events list needed CustomDropdown because it has five
              filters including a province; this has one, with four values.
            */}
            <nav aria-label={t("filterCategory")}>
              <ul className="flex flex-wrap gap-2 list-none p-0 m-0">
                {[undefined, ...NEWS_CATEGORIES].map((candidate) => {
                  const active = candidate === category;
                  return (
                    <li key={candidate ?? "all"}>
                      <Link
                        href={pageHref(1, candidate)}
                        aria-current={active ? "page" : undefined}
                        className={clsx(
                          "inline-flex items-center min-h-[44px] px-4 rounded-full border text-sm font-semibold no-underline transition-colors",
                          active
                            ? "border-primary bg-primary text-white"
                            : "border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary",
                        )}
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
          </div>

          {/*
            Why the headlines are not in the reader's language, said only to a
            reader for whom that is true.

            It was a boxed note on both pages, also crediting the source. On
            the English page that was a sentence the hero and every card had
            already said. What only this line can say is the language, and
            only /fr/news has the question, so it is shown there and it says
            that one thing.
          */}
          {locale !== HEADLINE_LANGUAGE && news.length > 0 && (
            <p className="mt-4 flex items-start gap-2 text-sm text-gray-600">
              <HiOutlineLanguage
                className="w-4 h-4 mt-0.5 shrink-0 text-gray-400"
                aria-hidden="true"
              />
              {t("languageNote")}
            </p>
          )}
        </div>

        {news.length > 0 && (
          <div
            className="flex flex-col gap-4"
            role="list"
            aria-label={t("listAriaLabel")}
          >
            {news.map((item, index) => (
              // The site's one entry animation, staggered and capped in CSS,
              // exactly as the job results list wears it. A class rather than
              // <Reveal>, which is a client component: nothing in this page's
              // own content is one, and a list fading in is no reason to add
              // the first.
              <div
                key={item._id}
                role="listitem"
                className="reveal-on-enter"
                style={{ "--reveal-index": index } as React.CSSProperties}
              >
                <Headline
                  item={item}
                  publishedDate={formatPublished(item.published_at, tag)}
                  publishedByLabel={t("publishedByLabel")}
                  publishedOnLabel={t("publishedOnLabel")}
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
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3.5 px-10 rounded-full transition-colors shadow-sm group no-underline"
          >
            {tCommon("browseJobs")}
            <HiOutlineArrowRight
              className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
              aria-hidden="true"
            />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
