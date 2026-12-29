import {
  HiOutlineArrowRight,
  HiOutlineCalendarDays,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineGlobeAlt,
  HiOutlineMapPin,
  HiOutlineUserGroup,
} from "react-icons/hi2";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/params";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import Eyebrow from "@/components/ui/Eyebrow";
import BrushUnderline from "@/components/ui/BrushUnderline";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";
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
  formatEventDate,
  formatEventTime,
  timeZoneAbbreviation,
} from "@/lib/event-datetime";
import { localeTags, type Locale } from "@/i18n/routing";
import { regionName, regionsFor } from "@/lib/regions";
import EventFilterBar from "./EventFilterBar";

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
 * A plain link rendered on the server, so the whole card is crawlable and
 * keyboard-operable with no client JavaScript, matching the job cards.
 *
 * Every time on it is formatted in the EVENT's zone and the READER's language.
 * Those are two different arguments to two different formatters and they are
 * not interchangeable: a Toronto career fair reads 6:00 p.m. to somebody in
 * Vancouver, because that is the hour they would turn up at, but the month
 * reads "juillet" to a French visitor.
 */
function EventCard({
  event,
  locale,
  cardAriaLabel,
  categoryLabel,
  formatLabel,
  onlineLabel,
  separator,
}: {
  event: EventRecord;
  locale: Locale;
  cardAriaLabel: string;
  categoryLabel: string;
  formatLabel: string;
  onlineLabel: string;
  separator: string;
}) {
  const tag = localeTags[locale];
  const date = formatEventDate(event.starts_at, event.timezone, tag);
  const from = formatEventTime(event.starts_at, event.timezone, tag);
  const until = formatEventTime(event.ends_at, event.timezone, tag);
  const zone = timeZoneAbbreviation(event.starts_at, event.timezone, tag);

  const place = event.city
    ? [event.city, regionName("Canada", event.state_province)]
        .filter(Boolean)
        .join(", ")
    : onlineLabel;

  return (
    <Link
      href={`/events/${event._id}`}
      className="block no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 rounded-xl"
      aria-label={cardAriaLabel}
    >
      <article
        className={`${PANEL_SURFACE} group p-5 sm:p-6 transition-shadow hover:shadow-md h-full flex flex-col`}
      >
        <div className="flex flex-wrap gap-2 mb-3">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
            {categoryLabel}
          </span>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
            {formatLabel}
          </span>
        </div>

        <h3 className="font-semibold text-lg text-gray-900 mb-2 group-hover:text-primary transition-colors">
          {event.title}
        </h3>

        <div className="flex flex-col gap-2 text-sm text-gray-500 mt-auto pt-3">
          <span className="inline-flex items-start gap-2">
            <HiOutlineCalendarDays
              className="w-4 h-4 md:w-5 md:h-5 text-gray-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              {date}
              {from && until && (
                <>
                  {", "}
                  {from} {separator} {until}
                  {zone ? ` ${zone}` : ""}
                </>
              )}
            </span>
          </span>
          <span className="inline-flex items-center gap-2">
            {event.format === "virtual" ? (
              <HiOutlineGlobeAlt
                className="w-4 h-4 md:w-5 md:h-5 text-gray-400 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <HiOutlineMapPin
                className="w-4 h-4 md:w-5 md:h-5 text-gray-400 shrink-0"
                aria-hidden="true"
              />
            )}
            {place}
          </span>
          <span className="inline-flex items-center gap-2">
            <HiOutlineUserGroup
              className="w-4 h-4 md:w-5 md:h-5 text-gray-400 shrink-0"
              aria-hidden="true"
            />
            {event.organizer_name}
          </span>
        </div>
      </article>
    </Link>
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

  const query = await searchParams;
  const when = asWhen(query.when);
  const category = asCategory(query.category);
  const format = asFormat(query.format);
  const province = asProvince(query.province);
  const city = query.city?.trim() || undefined;
  const page = Math.max(1, Number(query.page) || 1);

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

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>

      {/* Hero. Deliberately lighter than the job board's: events are a
          secondary surface and do not need a photo collage. */}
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
            {events.map((event) => (
              <div key={event._id} role="listitem">
                <EventCard
                  event={event}
                  locale={locale}
                  cardAriaLabel={t("cardAriaLabel", { title: event.title })}
                  categoryLabel={t(EVENT_CATEGORY_KEYS[event.category])}
                  formatLabel={t(EVENT_FORMAT_KEYS[event.format])}
                  onlineLabel={t("formatVirtual")}
                  separator={t("timeSeparator")}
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
