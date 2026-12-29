import type { Metadata } from "next";
import { cache } from "react";
import {
  HiOutlineArrowRight,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineCalendarDays,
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
import type { EventRecord } from "@/types/event";
import { EVENT_CATEGORY_KEYS, EVENT_FORMAT_KEYS } from "@/lib/event-fields";
import {
  formatEventRange,
  isUpcoming,
  timeZoneAbbreviation,
} from "@/lib/event-datetime";
import { regionName } from "@/lib/regions";
import { safeHttpUrl } from "@/lib/safe-url";

interface EventDetailPageProps {
  params: Promise<{ id: string; locale: string }>;
}

/**
 * One fetch per render pass. generateMetadata and the page body both need the
 * event, and React.cache means they share the single request rather than
 * asking the API twice for every view and every crawl.
 */
const getEvent = cache(async (id: string): Promise<EventRecord | null> => {
  try {
    return await getEventById(id);
  } catch {
    return null;
  }
});

export async function generateMetadata({
  params,
}: EventDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const locale = await resolveLocale(params);
  const event = await getEvent(id);
  const t = await getTranslations({ locale, namespace: "EventDetail" });

  if (!event) {
    return {
      title: t("metaNotFoundTitle"),
      description: t("metaNotFoundDescription"),
    };
  }
  return buildEventMetadata(event, locale);
}

/**
 * The description, which is rich text sanitized server side to a small
 * formatting allowlist.
 *
 * The guard is the one components/ui/JobDescriptor.tsx already applies: look
 * for the allowlisted tags before handing anything to dangerouslySetInnerHTML,
 * so a description that arrived as plain text renders as a paragraph with its
 * line breaks kept rather than as one run-on line. Deliberately the same
 * pattern rather than a second one.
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

/** One labelled block of the detail panel. */
const DetailRow = ({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex items-start gap-3">
    <Icon className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" aria-hidden="true" />
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
        {label}
      </p>
      <div className="text-sm text-gray-700 mt-0.5">{children}</div>
    </div>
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
  const event = await getEvent(id);

  /*
    No notFound() here, deliberately, and for a reason specific to events.
    A cancelled event is still served by the API and still has a page, because
    somebody holding a link to it has to be told it is off rather than shown a
    404 that reads as "this never existed". A missing event gets the same
    in-page panel, matching the job detail page, so one shape covers both and
    the header and footer stay around the message either way.
  */
  if (!event) {
    return (
      <>
        <Header />
        <div className="min-h-[60vh] flex items-center justify-center bg-gray-50 px-4">
          <div className={`${PANEL_SURFACE} max-w-md w-full p-8 text-center`}>
            <HiOutlineCalendarDays
              className="w-12 h-12 text-gray-300 mx-auto mb-4"
              aria-hidden="true"
            />
            <h1 className="text-xl font-semibold text-gray-900 mb-2">
              {t("notFoundTitle")}
            </h1>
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
        </div>
        <Footer />
      </>
    );
  }

  const tag = localeTags[locale];
  const when = formatEventRange(
    event.starts_at,
    event.ends_at,
    event.timezone,
    tEvents("timeSeparator"),
    tag,
  );
  const zone = timeZoneAbbreviation(event.starts_at, event.timezone, tag);
  const cancelled = event.status === "cancelled";
  const past = !isUpcoming(event.ends_at);

  const place = [
    event.venue_name,
    event.address,
    event.city,
    regionName("Canada", event.state_province),
  ]
    .filter(Boolean)
    .join(", ");

  // Both links come from an admin and are validated as http(s) by the API's
  // own schema. Checked again here because this renders an href, and
  // lib/safe-url is what the rest of the site uses for exactly that.
  const joinUrl = safeHttpUrl(event.online_url);
  const registerUrl = safeHttpUrl(event.registration_url);

  return (
    <>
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
      <Header />
      <div className="min-h-screen bg-gray-50">
        <main
          id="main-content"
          className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14"
        >
          <Link
            href="/events"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-primary transition-colors no-underline mb-6"
          >
            <span aria-hidden="true">&larr;</span> {t("backToEvents")}
          </Link>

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
            <div
              className="mb-6 rounded-xl border border-gray-200 bg-white p-5"
              role="status"
            >
              <p className="text-sm text-gray-600">{t("pastNotice")}</p>
            </div>
          )}

          <article className={`${PANEL_SURFACE} p-6 sm:p-8`}>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                {tEvents(EVENT_CATEGORY_KEYS[event.category])}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                {tEvents(EVENT_FORMAT_KEYS[event.format])}
              </span>
            </div>

            <h1 className="heading-2 mb-6">{event.title}</h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pb-6 mb-6 border-b border-gray-100">
              <DetailRow icon={HiOutlineCalendarDays} label={t("whenHeading")}>
                {when}
              </DetailRow>

              <DetailRow
                icon={
                  event.format === "virtual" ? HiOutlineGlobeAlt : HiOutlineMapPin
                }
                label={t("whereHeading")}
              >
                {place || t("onlineOnly")}
              </DetailRow>

              <DetailRow icon={HiOutlineUserGroup} label={t("organizerHeading")}>
                {event.organizer_name}
              </DetailRow>

              {zone && (
                <DetailRow
                  icon={HiOutlineGlobeAlt}
                  label={t("timeZoneHeading")}
                >
                  {/* Said plainly, because the times above are the event's and
                      not the reader's, and a visitor three time zones away has
                      no other way to know that. */}
                  {t("timeZoneNote", { zone })}
                </DetailRow>
              )}
            </div>

            <h2 className="text-base font-semibold text-gray-900 mb-3">
              {t("aboutHeading")}
            </h2>
            <DescriptionBody text={event.description} />

            {/* An event that is off, or already over, keeps its description and
                loses its calls to action: a live registration link on a
                cancelled event is how somebody ends up paying for a place at
                something that is not happening. */}
            {!cancelled && !past && (registerUrl || joinUrl) && (
              <div className="flex flex-wrap gap-3 mt-8">
                {registerUrl && (
                  <a
                    href={registerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3 px-8 min-h-[52px] rounded-full transition-colors shadow-sm no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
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
                    className="inline-flex items-center gap-2 border border-gray-200 bg-white hover:border-primary hover:text-primary text-gray-700 font-semibold py-3 px-8 min-h-[52px] rounded-full transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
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
          </article>

          <div className="mt-8 text-center">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 text-primary font-semibold hover:text-primary-hover transition-colors no-underline"
            >
              {t("seeAllEvents")}
              <HiOutlineArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </main>
      </div>
      <Footer />
    </>
  );
}
