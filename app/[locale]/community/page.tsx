import {
  HiOutlineArrowRight,
  HiOutlineCalendarDays,
  HiOutlineChatBubbleLeftRight,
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
import {
  CARD_FOCUS,
  CARD_SURFACE,
  CARD_TITLE,
} from "@/components/ui/cardStyles";
import clsx from "clsx";
import { loadHubFacts } from "@/lib/community-hub";
import { formatEventDate } from "@/lib/event-datetime";
import { HEADLINE_LANGUAGE, formatPublished } from "@/lib/news-fields";
import { localeTags } from "@/i18n/routing";

/**
 * The community hub.
 *
 * Events and news are the social half of the product, as distinct from the
 * job board, and they were each a top-level nav item competing with it. This
 * page is where that half lives, so the header carries one item instead of
 * two and the two sections have somewhere to belong.
 *
 * It does NOT own their URLs. They stay at /events and /news: the grouping is
 * navigation, not routing, so nothing already shared or indexed breaks and
 * neither page gains a level of nesting it has no use for.
 *
 * A server component whose own content adds no client component, like the
 * news list (the shared Header and Footer are the only ones on it). The entry
 * animation is the site's one rise, worn as a class (`reveal-on-enter`)
 * rather than through <Reveal>, which is a client component: three boxes
 * fading in are no reason to add the first.
 *
 * Each card carries one live fact from its list: the next event, the latest
 * headline (lib/community-hub.ts). That is the content this page has that
 * neither list has by itself, and it is why the page is regenerated on the
 * lists' own revalidation clocks rather than built once. A card is complete
 * without its fact, so a list that is empty, slow or down costs the page that
 * one line and nothing else.
 */
export default async function CommunityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);

  const t = await getTranslations("Community");
  const tEvents = await getTranslations("Events");
  const tag = localeTags[locale];

  const { nextEvent, latestHeadline } = await loadHubFacts();

  /** The one line of live content a card may carry. */
  interface Fact {
    label: string;
    title: string;
    /** Set when the title is not in the page's language. */
    titleLang?: string;
    detail: React.ReactNode;
  }

  /*
    The event's date is read in the EVENT's zone and the reader's language,
    as every other surface reads it (lib/event-datetime.ts): a Toronto fair is
    on the day it is on in Toronto, whoever is looking.

    The place is the city alone, or "Online" for a virtual event. The province
    is left to the events list on purpose: lib/regions.ts holds English names
    only, so adding it here would print "Montréal, Quebec" under a French
    label on a line whose whole job is to look cared for.
  */
  const eventFact: Fact | undefined = nextEvent && {
    label: t("nextEventLabel"),
    title: nextEvent.title,
    detail: [
      formatEventDate(nextEvent.starts_at, nextEvent.timezone, tag),
      nextEvent.format === "virtual"
        ? tEvents("formatVirtual")
        : nextEvent.city,
    ]
      .filter(Boolean)
      .join(" · "),
  };

  /*
    The headline and its publisher arrive from the feed in English, here as on
    the news list, so they are marked the same way: without it a French screen
    reader says them as French.
  */
  const newsFact: Fact | undefined = latestHeadline && {
    label: t("latestHeadlineLabel"),
    title: latestHeadline.title,
    titleLang: HEADLINE_LANGUAGE,
    detail: (
      <>
        <span lang={HEADLINE_LANGUAGE}>{latestHeadline.publisher}</span>
        {" · "}
        {formatPublished(latestHeadline.published_at, tag)}
      </>
    ),
  };

  const sections = [
    {
      href: "/events" as const,
      icon: HiOutlineCalendarDays,
      title: t("eventsTitle"),
      body: t("eventsBody"),
      cta: t("eventsCta"),
      fact: eventFact,
    },
    {
      href: "/news" as const,
      icon: HiOutlineNewspaper,
      title: t("newsTitle"),
      body: t("newsBody"),
      cta: t("newsCta"),
      fact: newsFact,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>

      {/* The inner container carries the same side padding as <main> below,
          so the heading and the content under it share one left edge. The
          section used to pad itself instead, around an unpadded container,
          which set the hero 24px to the left of everything beneath it. */}
      <section className="py-10 bg-white mobile:py-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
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
        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6"
          role="list"
          aria-label={t("sectionsAriaLabel")}
        >
          {sections.map((section, index) => {
            const Icon = section.icon;
            return (
              <div
                key={section.href}
                role="listitem"
                className="reveal-on-enter"
                style={{ "--reveal-index": index } as React.CSSProperties}
              >
                {/* The link is the card: the same surface, hover and focus
                    ring a job card has (components/ui/cardStyles), since the
                    whole of it is one target. */}
                <Link
                  href={section.href}
                  className={clsx(
                    CARD_SURFACE,
                    CARD_FOCUS,
                    "group flex h-full flex-col p-6 sm:p-8 no-underline",
                  )}
                >
                  <span className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <h2 className="heading-3 mb-2 group-hover:text-primary transition-colors">
                    {section.title}
                  </h2>
                  <p className="body-text mb-5">{section.body}</p>
                  {/*
                    The fact and the call to action are pinned to the bottom
                    together. With only the link pinned, the fact sat in flow
                    under the description, so a description one line longer
                    in one card set its divider and label 26px below its
                    neighbour's.

                    Inside it the title and the detail each reserve two lines
                    as well as being clamped to two, the way the recommended
                    job cards reserve theirs: a one-line event title beside a
                    two-line headline, or a long department name that wraps,
                    would otherwise move everything under it.
                  */}
                  <div className="mt-auto">
                    {section.fact && (
                      <div className="mb-5 border-t border-gray-100 pt-4">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                          {section.fact.label}
                        </p>
                        <p
                          lang={section.fact.titleLang}
                          className={clsx(
                            CARD_TITLE,
                            "text-base line-clamp-2 min-h-[2.75em]",
                          )}
                        >
                          {section.fact.title}
                        </p>
                        <p className="mt-1 text-sm text-gray-600 line-clamp-2 min-h-10">
                          {section.fact.detail}
                        </p>
                      </div>
                    )}
                    <span className="inline-flex items-center gap-2 text-primary font-semibold">
                      {section.cta}
                      <HiOutlineArrowRight
                        className="w-4 h-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>

        {/*
          The member feed, named but not linked.

          It is a "coming soon" placeholder behind sign-in today, so there is
          nothing to send a reader to. Saying what is being built beats a third
          card that looks clickable and is not, and beats leaving the reader to
          infer that events and news are all "community" will ever mean.
        */}
        <div
          className={`${PANEL_SURFACE} reveal-on-enter mt-6 p-6 sm:p-8 flex gap-4`}
          style={{ "--reveal-index": sections.length } as React.CSSProperties}
        >
          <span className="w-12 h-12 shrink-0 rounded-xl bg-gray-100 text-gray-400 flex items-center justify-center">
            <HiOutlineChatBubbleLeftRight
              className="w-6 h-6"
              aria-hidden="true"
            />
          </span>
          <div>
            <h2 className="heading-3 mb-2 text-gray-700">{t("soonTitle")}</h2>
            <p className="body-text">{t("soonBody")}</p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
