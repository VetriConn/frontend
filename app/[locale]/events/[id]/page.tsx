import type { Metadata } from "next";
import { cache } from "react";
import {
  HiOutlineArrowRight,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineCalendarDays,
  HiOutlineChevronRight,
  HiOutlineExclamationTriangle,
  HiOutlineGlobeAlt,
  HiOutlineMapPin,
  HiOutlineUserGroup,
} from "react-icons/hi2";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/params";
import { localeTags, type Locale } from "@/i18n/routing";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildEventMetadata, generateEventSchema } from "@/lib/seo";
import { getEventById } from "@/lib/api/events";
import { lookUpListing, type ListingLookup } from "@/lib/listing-lookup";
import type { EventRecord } from "@/types/event";
import { EVENT_CATEGORY_KEYS, EVENT_FORMAT_KEYS } from "@/lib/event-fields";
import { JOB_TAG_CLASS } from "@/lib/job-display";
import {
  formatEventRange,
  isUpcoming,
  timeZoneAbbreviation,
} from "@/lib/event-datetime";
import { localizedRegionName } from "@/lib/regions";
import { safeHttpUrl } from "@/lib/safe-url";

interface EventDetailPageProps {
  params: Promise<{ id: string; locale: string }>;
}

/**
 * One fetch per render pass. generateMetadata and the page body both need the
 * event, and React.cache means they share the single request rather than
 * asking the API twice for every view and every crawl. A failed fetch says
 * whether the event is missing or the API could not be asked (see
 * lib/listing-lookup.ts).
 */
const getEvent = cache(
  (id: string): Promise<ListingLookup<EventRecord>> =>
    lookUpListing(() => getEventById(id)),
);

export async function generateMetadata({
  params,
}: EventDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const locale = await resolveLocale(params);
  const lookup = await getEvent(id);

  if (lookup.state === "unavailable") {
    /*
      The API could not be asked, which says nothing about the event. The
      page says nothing of its own and takes the events list's metadata from
      the layout, with no noindex: a crawler that came by during a short
      outage would be told to drop an event that is still on.
    */
    return {};
  }

  const t = await getTranslations({ locale, namespace: "EventDetail" });

  if (lookup.state === "missing") {
    /*
      A missing event is served as a 200 with the in-page panel, for the
      reason given in the page body below, so the status code cannot keep it
      out of a search index. This does, as on the job detail page. `follow`
      stays on: the panel links back to the events list.
    */
    return {
      title: t("metaNotFoundTitle"),
      description: t("metaNotFoundDescription"),
      robots: { index: false, follow: true },
    };
  }
  return buildEventMetadata(lookup.value, locale);
}

/**
 * The description, which is rich text sanitized server side to a small
 * formatting allowlist.
 *
 * The guard is the one components/ui/JobDescriptor.tsx already applies: look
 * for the allowlisted tags before handing anything to dangerouslySetInnerHTML,
 * so a description that arrived as plain text renders as a paragraph with its
 * line breaks kept rather than as one run-on line. Deliberately the same
 * pattern rather than a second one, and the same two class strings, so an
 * event's body copy and a job's are set identically.
 */
const DescriptionBody = ({ text }: { text: string }) => {
  const looksLikeHtml = /<\/?(p|ul|ol|li|br|strong|b|em|i|u|a)\b/i.test(text);
  if (looksLikeHtml) {
    return (
      <div
        className="rich-text text-sm text-gray-600 leading-relaxed"
        // Safe: sanitized server-side to a small formatting allowlist.
        dangerouslySetInnerHTML={{ __html: text }}
      />
    );
  }
  return (
    <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
      {text}
    </p>
  );
};

/**
 * One fact in the summary card: an icon, what the fact is, and the fact.
 *
 * The label is sentence case in the muted grey, the way the job page's summary
 * sets its labels, rather than the small tracked capitals this page used to
 * have, which were a second label language for the same job. It is gray-500
 * and not the job page's gray-400, because 12px text in gray-400 on white does
 * not reach AA contrast: copy the shape, not the colour.
 *
 * The <div> holds a <dt> and its <dd>s and nothing else, which is the one
 * grouping HTML allows inside a <dl>. So the icon sits INSIDE the <dt>,
 * placed in the padding to its left, rather than beside the pair in a wrapper
 * of its own: a second div, or an svg as a sibling of the dt, is not a list
 * item, and an accessibility checker rejects every term in the list for it.
 */
const SummaryRow = ({
  icon: Icon,
  label,
  children,
  note,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
  /** A second line under the value, for a qualification of it. */
  note?: React.ReactNode;
}) => (
  <div className="relative pl-7 md:pl-8">
    <dt className="text-xs text-gray-500 mb-0.5">
      <Icon
        className="absolute left-0 top-0.5 w-4 h-4 md:w-5 md:h-5 text-gray-400"
        aria-hidden="true"
      />
      {label}
    </dt>
    <dd className="text-sm font-medium text-gray-900">{children}</dd>
    {note && <dd className="text-xs text-gray-500 mt-1">{note}</dd>}
  </div>
);

/** The site chrome every state of this page sits in. */
const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen flex flex-col bg-gray-50">
    {/*
      Wrapped, sticky and white, exactly as the events list wraps it. The
      header has no background of its own, so unwrapped it was whatever the
      page behind it happened to be, and it scrolled away where the list's
      stays put: two different headers one click apart.
    */}
    <div className="sticky top-0 z-50 bg-white">
      <Header />
    </div>
    {children}
    <Footer />
  </div>
);

export default async function EventDetailPage({
  params,
}: EventDetailPageProps) {
  const { id } = await params;
  const locale: Locale = await resolveLocale(params);
  setRequestLocale(locale);

  const t = await getTranslations("EventDetail");
  const tEvents = await getTranslations("Events");
  const tNav = await getTranslations("Nav");
  const tProvince = await getTranslations("Provinces");
  const lookup = await getEvent(id);

  /*
    No notFound() here, deliberately, and for a reason specific to events.
    A cancelled event is still served by the API and still has a page, because
    somebody holding a link to it has to be told it is off rather than shown a
    404 that reads as "this never existed". A missing event gets the same
    in-page panel, matching the job detail page, so one shape covers both and
    the header and footer stay around the message either way.
  */
  if (lookup.state !== "found") {
    return (
      <Shell>
        <main
          id="main-content"
          className="flex-1 flex items-center justify-center px-4 py-16"
        >
          <div className={`${PANEL_SURFACE} max-w-md w-full p-8 text-center`}>
            <HiOutlineCalendarDays
              className="w-12 h-12 text-gray-300 mx-auto mb-4"
              aria-hidden="true"
            />
            <h1 className="heading-3 mb-2">{t("notFoundTitle")}</h1>
            <p className="text-gray-500 mb-6">{t("notFoundBody")}</p>
            <Link
              href="/events"
              className="text-primary font-medium hover:underline no-underline"
            >
              {/* The arrow is decorative and sits outside the translated
                  string, so a translator cannot lose it or leave it pointing
                  the wrong way. */}
              <span aria-hidden="true">&larr;</span> {t("backToEvents")}
            </Link>
          </div>
        </main>
      </Shell>
    );
  }

  const event = lookup.value;
  const tag = localeTags[locale];
  const when = formatEventRange(
    event.starts_at,
    event.ends_at,
    event.timezone,
    tEvents,
    tag,
  );
  const zone = timeZoneAbbreviation(event.starts_at, event.timezone, tag);
  const cancelled = event.status === "cancelled";
  const past = !isUpcoming(event.ends_at);

  const place = [
    event.venue_name,
    event.address,
    event.city,
    localizedRegionName(tProvince, "Canada", event.state_province),
  ]
    .filter(Boolean)
    .join(", ");

  // Both links come from an admin and are validated as http(s) by the API's
  // own schema. Checked again here because this renders an href, and
  // lib/safe-url is what the rest of the site uses for exactly that.
  const joinUrl = safeHttpUrl(event.online_url);
  const registerUrl = safeHttpUrl(event.registration_url);

  // An event that is off, or already over, keeps its description and loses
  // its calls to action: a live registration link on a cancelled event is how
  // somebody ends up paying for a place at something that is not happening.
  const showActions = !cancelled && !past && Boolean(registerUrl || joinUrl);

  return (
    <Shell>
      {/*
        A cancelled event keeps its markup rather than losing it.

        Dropping it looks like the cautious choice and is the opposite: a rich
        result already in the index does not disappear because the markup
        went away, so the search listing would carry on inviting people to
        something that is not happening. The schema carries eventStatus, and
        generateEventSchema maps a cancelled event to EventCancelled, which is
        how the listing gets struck through instead of left standing.
      */}
      <JsonLd data={generateEventSchema(event, locale)} />

      <main
        id="main-content"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10"
      >
        {/*
          Where this page sits, as links back up. It starts at Community and
          not at the site root: the header already carries the way home, and
          a breadcrumb earns its row by saying what the header does not.
        */}
        <nav
          aria-label={t("breadcrumbLabel")}
          className="flex items-center gap-1.5 text-sm text-gray-500 mb-6"
        >
          {/* Community first: the events list sits under it in the
              navigation (D14), and on this page the header lights Community
              rather than naming Events anywhere, so this row is what ties
              the two together. */}
          <Link
            href="/community"
            className="text-gray-500 hover:text-gray-700 transition-colors no-underline shrink-0"
          >
            {tNav("community")}
          </Link>
          <HiOutlineChevronRight
            className="w-3 h-3 md:w-4 md:h-4 text-gray-400 shrink-0"
            aria-hidden="true"
          />
          <Link
            href="/events"
            className="text-gray-500 hover:text-gray-700 transition-colors no-underline shrink-0"
          >
            {t("breadcrumbEvents")}
          </Link>
          <HiOutlineChevronRight
            className="w-3 h-3 md:w-4 md:h-4 text-gray-400 shrink-0"
            aria-hidden="true"
          />
          <span
            aria-current="page"
            className="text-gray-700 font-medium truncate min-w-0"
          >
            {event.title}
          </span>
        </nav>

        {cancelled && (
          <div
            className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-5"
            role="status"
          >
            <div className="flex items-start gap-3">
              <HiOutlineExclamationTriangle
                className="w-5 h-5 text-rose-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-rose-900">
                  {t("cancelledTitle")}
                </h2>
                <p className="text-sm text-rose-800 mt-1">
                  {event.cancellation_reason
                    ? t("cancelledWithReason", {
                        reason: event.cancellation_reason,
                      })
                    : t("cancelledBody")}
                </p>
              </div>
            </div>
          </div>
        )}

        {!cancelled && past && (
          <div className={`${PANEL_SURFACE} mb-6 p-5`} role="status">
            <p className="text-sm text-gray-600">{t("pastNotice")}</p>
          </div>
        )}

        {/*
          Two columns from `lg`, one below it, and one breakpoint family for
          both halves of that decision. The job page this layout follows
          switches its row at `md` and its sidebar width at `tablet`, which
          overlap at exactly 768px and leave the main column with no width
          there. Here the columns and everything that depends on them key off
          `lg` alone.

          It is a grid with the three parts placed by hand, rather than a main
          column beside a sidebar, so that the order can differ by width. The
          rows are auto then 1fr: the summary spans both, and without that a
          card taller than the title shares its extra height between the two
          rows, which opens a gap between the title and the description. In
          the source, and on a phone, it runs title, then the summary, then
          the description: when and where come before the long read. From
          `lg` the summary moves to the right-hand column and spans both rows.
        */}
        <article className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-6">
          <header className="lg:col-start-1 lg:row-start-1">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className={JOB_TAG_CLASS}>
                {tEvents(EVENT_CATEGORY_KEYS[event.category])}
              </span>
              <span className={JOB_TAG_CLASS}>
                {tEvents(EVENT_FORMAT_KEYS[event.format])}
              </span>
            </div>
            <h1 className="heading-1 text-balance">{event.title}</h1>
          </header>

          <aside
            aria-label={t("detailsLabel")}
            className="lg:col-start-2 lg:row-start-1 lg:row-span-2"
          >
            {/*
              Sticky under the header from `lg`, so on a long description the
              time, the place and the way to register stay in view. top-28
              clears the sticky header above it with room to spare.
            */}
            <div className={`${PANEL_SURFACE} p-6 lg:sticky lg:top-28`}>
              <dl className="space-y-4">
                <SummaryRow
                  icon={HiOutlineCalendarDays}
                  label={t("whenHeading")}
                  // Said plainly, and beside the times it qualifies. The
                  // abbreviation in the line above says which zone; this says
                  // whose, the event's and not the reader's, and a visitor
                  // three time zones away has no other way to know that.
                  note={zone ? t("timeZoneNote", { zone }) : undefined}
                >
                  {when}
                </SummaryRow>

                <SummaryRow
                  icon={
                    event.format === "virtual"
                      ? HiOutlineGlobeAlt
                      : HiOutlineMapPin
                  }
                  label={t("whereHeading")}
                >
                  {place || t("onlineOnly")}
                </SummaryRow>

                <SummaryRow
                  icon={HiOutlineUserGroup}
                  label={t("organizerHeading")}
                >
                  {event.organizer_name}
                </SummaryRow>
              </dl>

              {showActions && (
                <div className="flex flex-col gap-3 mt-6">
                  {registerUrl && (
                    <a
                      href={registerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary-hover text-white font-semibold text-sm py-3 px-4 min-h-[44px] rounded-lg transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
                    >
                      {t("registerCta")}
                      <HiOutlineArrowTopRightOnSquare
                        className="w-4 h-4"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                  {joinUrl && (
                    <a
                      href={joinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold text-sm py-3 px-4 min-h-[44px] rounded-lg transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
                    >
                      {t("joinCta")}
                      <HiOutlineArrowTopRightOnSquare
                        className="w-4 h-4"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </div>
              )}
            </div>
          </aside>

          <section className="lg:col-start-1 lg:row-start-2">
            <h2 className="heading-3 mb-3">{t("aboutHeading")}</h2>
            <DescriptionBody text={event.description} />
          </section>
        </article>

        <div className="mt-10">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 text-primary font-semibold hover:text-primary-hover transition-colors no-underline"
          >
            {t("seeAllEvents")}
            <HiOutlineArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
    </Shell>
  );
}
