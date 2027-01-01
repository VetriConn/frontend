import {
  HiOutlineArrowRight,
  HiOutlineCalendarDays,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineMapPin,
  HiOutlineUserGroup,
} from "react-icons/hi2";
import clsx from "clsx";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/params";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";
import {
  CARD_FOCUS_WITHIN,
  CARD_META_ICON,
  CARD_META_ROW,
  CARD_SURFACE,
  CARD_TITLE,
} from "@/components/ui/cardStyles";
import { JOB_TAG_CLASS } from "@/lib/job-display";
import { getEvents, type EventsPage } from "@/lib/api/events";
import {
  EVENT_CATEGORIES,
  EVENT_FORMATS,
  EVENT_WHEN,
  type EventCategory,
  type EventFormat,
  type EventRecord,
  type EventWhen,
} from "@/types/event";
import { EVENT_CATEGORY_KEYS, EVENT_FORMAT_KEYS } from "@/lib/event-fields";
import {
  eventRangeParts,
  type EventRangeTranslator,
} from "@/lib/event-datetime";
import { lastPageWhenPastEnd, parsePageParam } from "@/lib/list-pagination";
import { localeTags, type Locale } from "@/i18n/routing";
import { localizedRegionName, regionsFor } from "@/lib/regions";
import EventFilterBar from "./EventFilterBar";
import EventsHero from "./EventsHero";

const PAGE_SIZE = 12;

/*
 * Narrowing the query string.
 *
 * Anything can arrive in a URL, and an unrecognised value sent on to the API
 * comes back a 400, which this page would render as "couldn't load events"
 * for what is really a typo in a link. Each filter is dropped unless it is one
 * of the values the API's own enum accepts.
 */
function asCategory(value?: string): EventCategory | undefined {
  return EVENT_CATEGORIES.find((candidate) => candidate === value);
}

function asFormat(value?: string): EventFormat | undefined {
  return EVENT_FORMATS.find((candidate) => candidate === value);
}

function asWhen(value?: string): EventWhen {
  return EVENT_WHEN.find((candidate) => candidate === value) ?? "upcoming";
}

/** A province code, or nothing. Validated against the shared region list. */
function asProvince(value?: string): string | undefined {
  if (!value) return undefined;
  return regionsFor("Canada").some((region) => region.code === value)
    ? value
    : undefined;
}

/**
 * Link back to this page with the filters preserved. Page 1 keeps a clean URL.
 *
 * Locale-free on purpose: these strings go to the locale-aware Link from
 * @/i18n/navigation, which adds the /en or /fr prefix itself.
 */
function pageHref(
  page: number,
  filters: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/events?${query}` : "/events";
}

// ── Event card ───────────────────────────────────────────────────────────────

/**
 * One event, on the shared card tokens.
 *
 * The card is components/ui/cardStyles.ts rather than a panel with a shadow
 * bolted on: those tokens are what a card that answers a pointer and a
 * keyboard is made of here, and the news list beside this one in Community
 * uses the same ones, so the two lists read as one family.
 *
 * The date leads, above the title. On a job card the role is the lead fact
 * and everything else qualifies it; on an event card the question a reader
 * brings is "when", and a date set in the same small grey line as the
 * organizer made them hunt for it.
 *
 * The link is the title, stretched over the card with an `after:` overlay, so
 * the whole card answers a click while the link's own text stays the event's
 * name. It carries no aria-label. An aria-label replaces a link's content for
 * its accessible name, and the one this card used to have named only the
 * title, so somebody moving through the list by link never heard a date at
 * all. aria-describedby points at the date line instead: the name is the
 * title and the description is when it is.
 *
 * Every time on it is formatted in the EVENT's zone and the READER's language.
 * Those are two different arguments to two different formatters and they are
 * not interchangeable: a Toronto career fair reads 6:00 p.m. to somebody in
 * Vancouver, because that is the hour they would turn up at, but the month
 * reads "juillet" to a French visitor.
 *
 * The line itself comes from eventRangeParts, the rule the event's own page
 * uses, so an event that ends on a later day shows both dates here too. The
 * card used to print the start date and two clock times, which made a
 * three-day event read as starting and ending at the same moment.
 *
 * The title is held to three lines and may break inside a word. A title can
 * be 200 characters, and one long slash-joined word ran straight out of the
 * card on a phone. Only the painting is cut: the whole title is still the
 * link's text, so it is still the link's accessible name.
 */
function EventCard({
  event,
  locale,
  categoryLabel,
  formatLabel,
  provinceLabel,
  t,
}: {
  event: EventRecord;
  locale: Locale;
  categoryLabel: string;
  formatLabel: string;
  /** Already in the reader's language, like the two labels above it. */
  provinceLabel: string;
  /** The Events translator: eventRangeParts picks the words of the range. */
  t: EventRangeTranslator;
}) {
  const when = eventRangeParts(
    event.starts_at,
    event.ends_at,
    event.timezone,
    t,
    localeTags[locale],
  );
  const whenId = `event-${event._id}-when`;

  /*
    A place only when there is one. This row used to fall back to the word
    "Online" whenever the city was missing, which printed "Online" twice on
    every virtual event, once here and once in the format chip below, and
    would have printed it beside a map pin for any in-person event saved
    without a city. The chip already says how an event is held; this row says
    where, and an online event has no where.
  */
  const place = event.city
    ? [event.city, provinceLabel].filter(Boolean).join(", ")
    : null;

  return (
    <article
      className={clsx(
        CARD_SURFACE,
        CARD_FOCUS_WITHIN,
        "group relative p-4 md:p-6 h-full flex flex-col",
      )}
    >
      {when && (
        <p id={whenId} className="flex items-start gap-2 text-sm mb-2">
          <HiOutlineCalendarDays
            className={clsx(CARD_META_ICON, "mt-0.5")}
            aria-hidden="true"
          />
          <span>
            <span className="font-semibold text-gray-900">{when.lead}</span>
            <span className="text-gray-600">{when.rest}</span>
          </span>
        </p>
      )}

      <h3
        className={clsx(
          CARD_TITLE,
          "text-lg md:text-xl mb-3 line-clamp-3 wrap-anywhere",
        )}
      >
        <Link
          href={`/events/${event._id}`}
          aria-describedby={when ? whenId : undefined}
          // The card draws the focus ring (CARD_FOCUS_WITHIN), so the link
          // itself stays quiet rather than drawing a second one inside it.
          // outline-hidden, not outline-none: it leaves a transparent outline,
          // which forced-colors mode repaints. That mode removes box shadows,
          // and the card's ring is one, so with no outline at all keyboard
          // focus would simply vanish there.
          className="no-underline text-current transition-colors group-hover:text-primary focus:outline-hidden after:absolute after:inset-0 after:rounded-xl"
        >
          {event.title}
        </Link>
      </h3>

      <div className="flex flex-col gap-1.5 text-gray-600 mb-4">
        {place && (
          <p className={CARD_META_ROW}>
            <HiOutlineMapPin className={CARD_META_ICON} aria-hidden="true" />
            <span className="truncate">{place}</span>
          </p>
        )}
        <p className={CARD_META_ROW}>
          <HiOutlineUserGroup className={CARD_META_ICON} aria-hidden="true" />
          <span className="truncate">{event.organizer_name}</span>
        </p>
      </div>

      {/* The product's one tag treatment, at the foot of the card where the
          job cards put theirs. Both chips, never a grey one: lib/job-display
          explains why a tag is one tint of the brand red and nothing else. */}
      <div className="flex flex-wrap gap-2 mt-auto">
        <span className={JOB_TAG_CLASS}>{categoryLabel}</span>
        <span className={JOB_TAG_CLASS}>{formatLabel}</span>
      </div>
    </article>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default async function EventsPage({
  params: routeParams,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    when?: string;
    category?: string;
    format?: string;
    province?: string;
    city?: string;
    page?: string;
  }>;
}) {
  const locale = await resolveLocale(routeParams);
  setRequestLocale(locale);

  const t = await getTranslations("Events");
  const tCommon = await getTranslations("Common");
  const tProvince = await getTranslations("Provinces");

  const query = await searchParams;
  const when = asWhen(query.when);
  const category = asCategory(query.category);
  const format = asFormat(query.format);
  const province = asProvince(query.province);
  const city = query.city?.trim() || undefined;
  const page = parsePageParam(query.page);

  let result: EventsPage = { events: [] };
  let fetchFailed = false;
  try {
    result = await getEvents({
      page,
      limit: PAGE_SIZE,
      when,
      category,
      format,
      province,
      city,
    });
  } catch {
    // A list page says so in the page rather than throwing to the error
    // boundary: the header, the filters and the footer are still useful.
    fetchFailed = true;
  }

  const events = result.events;
  const totalItems = result.pagination?.totalItems ?? events.length;
  const totalPages = result.pagination?.totalPages ?? 1;

  const activeFilters = {
    when: when === "upcoming" ? undefined : when,
    category,
    format,
    province,
    city,
  };
  const filtered = Boolean(category || format || province || city);

  // A page number past the end, from an old bookmark or a search result that
  // outlived the events it listed, goes to the last page that has any. It
  // used to render the "no events" copy under a count that said otherwise,
  // with no pager to get back by.
  const lastPage = lastPageWhenPastEnd(page, totalItems, totalPages);
  if (lastPage !== null) {
    redirect({ href: pageHref(lastPage, activeFilters), locale });
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>

      <EventsHero />

      <main
        id="main-content"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 scroll-mt-24"
      >
        <div className="mb-8">
          <h2 className="heading-2">
            {when === "past" ? t("pastHeading") : t("upcomingHeading")}
            <span className="text-primary">.</span>
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {/* An ICU plural rather than a ternary: French treats zero as
                singular and agrees the noun with it, so the branches belong
                in the catalogue. */}
            {fetchFailed
              ? t("loadFailedShort")
              : t("eventCount", { count: totalItems })}
          </p>
        </div>

        <EventFilterBar
          values={{
            when,
            category: category ?? "",
            format: format ?? "",
            province: province ?? "",
            city: city ?? "",
          }}
        />

        {events.length > 0 && (
          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6"
            role="list"
            aria-label={t("listAriaLabel")}
          >
            {events.map((event, index) => (
              // The theme's one entry animation, worn as the bare class and
              // not through <Reveal>, which is a client component: this list
              // is server-rendered and stays that way. The stagger is capped
              // in CSS, and reduced motion gets the finished state.
              <div
                key={event._id}
                role="listitem"
                className="reveal-on-enter h-full"
                style={{ "--reveal-index": index } as React.CSSProperties}
              >
                <EventCard
                  event={event}
                  locale={locale}
                  categoryLabel={t(EVENT_CATEGORY_KEYS[event.category])}
                  formatLabel={t(EVENT_FORMAT_KEYS[event.format])}
                  provinceLabel={localizedRegionName(
                    tProvince,
                    "Canada",
                    event.state_province,
                  )}
                  t={t}
                />
              </div>
            ))}
          </div>
        )}

        {events.length === 0 && (
          <div className="text-center py-16">
            <HiOutlineCalendarDays
              className="w-16 h-16 text-gray-300 mx-auto mb-4"
              aria-hidden="true"
            />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              {fetchFailed
                ? t("emptyLoadFailed")
                : filtered
                  ? t("emptyNoMatch")
                  : t("emptyNone")}
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              {fetchFailed
                ? t("emptyLoadFailedBody")
                : filtered
                  ? t("emptyNoMatchBody")
                  : t("emptyNoneBody")}
            </p>
            {filtered && !fetchFailed && (
              <Link
                href="/events"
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
                href={`${pageHref(page - 1, activeFilters)}#main-content`}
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
                href={`${pageHref(page + 1, activeFilters)}#main-content`}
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
            // transition-colors, not transition-all: only the fill changes,
            // and "all" would ease whatever else is ever added to this line.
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
