import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/params";
import { buildPageMetadata } from "@/lib/seo";

/**
 * The privacy policy the terms have referred to since July 2025 without it
 * existing anywhere a reader could reach.
 *
 * Written against the code: the collection list matches the data export
 * registry, the retention figures match what the backend enforces, and the
 * analytics section matches docs/telemetry.md. Where something has not been
 * settled, such as the legal review and the status of the visitor hash, this
 * says so rather than asserting a position the organisation has not taken.
 *
 * Not reviewed by a lawyer as of this writing. The page used to say so to
 * the reader; that notice was removed as a business decision, so this
 * comment is now the only record of it. Anyone changing this file should
 * know which parts are described from code and which are claims nobody has
 * checked, and the Canadian-law section is the second kind.
 *
 * The text now lives in the Privacy namespace of the message catalogue,
 * because it exists in English and French. The French is a translation of
 * this same document, not a separate policy: if you change a retention
 * figure or a claim here, change it in both or the two languages state
 * different things to different readers, which for a privacy policy is a
 * compliance problem rather than a copy problem.
 */

/** The editorial revision date, formatted per locale by the formatter. */
const LAST_UPDATED = new Date("2026-11-14T00:00:00Z");

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("privacyTitle"),
    description: t("privacyDescription"),
    path: "/privacy",
  });
}

const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2 className="font-lato text-xl font-bold text-text mt-10 mb-3">
    {children}
  </h2>
);

const H3 = ({ children }: { children: React.ReactNode }) => (
  <h3 className="font-lato text-base font-bold text-text mt-6 mb-2">
    {children}
  </h3>
);

const P = ({ children }: { children: React.ReactNode }) => (
  <p className="font-open-sans text-base leading-relaxed text-gray-700 mb-4">
    {children}
  </p>
);

const UL = ({ items }: { items: React.ReactNode[] }) => (
  <ul className="mb-4 space-y-2 font-open-sans text-base leading-relaxed text-gray-700">
    {items.map((item, i) => (
      <li key={i} className="flex gap-2.5">
        <span
          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
          aria-hidden="true"
        />
        <span className="min-w-0">{item}</span>
      </li>
    ))}
  </ul>
);

/** Renders the <b> tag the catalogue uses for a bolded lead-in. */
const bold = (chunks: React.ReactNode) => (
  <strong className="font-semibold">{chunks}</strong>
);

export default async function PrivacyPolicyPage({ params }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);

  const t = await getTranslations("Privacy");
  const format = await getFormatter();

  // "14 November 2026" / "14 novembre 2026", from one Date rather than a
  // pre-formatted string per language.
  const lastUpdated = format.dateTime(LAST_UPDATED, {
    dateStyle: "long",
    timeZone: "UTC",
  });

  const linkClass = "text-primary hover:underline";

  return (
    // No min-width on the wrapper. It carried min-w-80, which is 20rem and so
    // only 320px at the default text size: with the site's own Large or
    // Extra-large setting the floor rose to 358px and 400px, and the page
    // scrolled sideways on a phone.
    <div className="max-w-screen-2xl mx-auto">
      <div className="sticky bg-white top-0 left-0 z-50">
        <Header />
      </div>

      {/* The landmark holds the document and not the navigation above it.
          It used to wrap the header as well, so "Skip to main content"
          landed back on the first nav link and skipped nothing. scroll-mt
          keeps the first line clear of the sticky header. */}
      <main
        id="main-content"
        className="mx-auto max-w-3xl px-5 py-10 md:px-8 md:py-14 scroll-mt-24"
      >
        <h1 className="font-lato text-3xl md:text-4xl font-bold text-text">
          {t("title")}
        </h1>
        <p className="mt-2 font-open-sans text-sm text-gray-500">
          {t("lastUpdated", { date: lastUpdated })}
        </p>

        <P>{t("intro")}</P>

        <H2>{t("collectHeading")}</H2>

        <H3>{t("givenHeading")}</H3>
        <UL
          items={[
            t("given1"),
            t("given2"),
            t("given3"),
            t("given4"),
            t("given5"),
            t("given6"),
            t("given7"),
          ]}
        />

        <H3>{t("automaticHeading")}</H3>
        <UL
          items={[
            t("automatic1"),
            t.rich("automatic2", {
              cookies: (chunks) => (
                <Link href="/cookies" className={linkClass}>
                  {chunks}
                </Link>
              ),
            }),
          ]}
        />

        <H2>{t("whyHeading")}</H2>
        <UL
          items={[t("why1"), t("why2"), t("why3"), t("why4"), t("why5")]}
        />

        <H2>{t("whoHeading")}</H2>
        <P>{t("who1")}</P>
        <P>{t("who2")}</P>
        <P>{t("who3")}</P>
        <P>{t("who4")}</P>

        <H2>{t("retentionHeading")}</H2>
        <UL
          items={[
            t("retention1"),
            t("retention2"),
            t("retention3"),
            t("retention4"),
            t("retention5"),
          ]}
        />

        <H2>{t("rightsHeading")}</H2>
        <P>{t("rightsIntro")}</P>
        <UL
          items={[
            t.rich("rights1", { b: bold }),
            t.rich("rights2", { b: bold }),
            t.rich("rights3", { b: bold }),
            t.rich("rights4", { b: bold }),
          ]}
        />

        <H2>{t("straightHeading")}</H2>
        <P>{t.rich("straight1", { b: bold })}</P>
        <P>{t.rich("straight2", { b: bold })}</P>
        <P>{t.rich("straight3", { b: bold })}</P>

        <H2>{t("changesHeading")}</H2>
        <P>{t("changes1")}</P>

        <H2>{t("contactHeading")}</H2>
        <P>
          {t.rich("contact1", {
            contact: (chunks) => (
              <Link href="/#contact-section" className={linkClass}>
                {chunks}
              </Link>
            ),
          })}
        </P>
      </main>

      <Footer />
    </div>
  );
}
