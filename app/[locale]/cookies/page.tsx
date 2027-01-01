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
 * Written for a reader, not for a developer.
 *
 * The first version of this page listed storage keys in a monospace table,
 * which is a debugging aid rather than a policy: nobody deciding whether to
 * trust us needs to know a key is called vc_visit_sent. The cookies are now
 * grouped by what they do, in prose, which is how every policy worth
 * copying is written.
 *
 * Still accurate against the code. Each group below corresponds to
 * something this repository actually sets, and the retention figures are
 * the ones the backend enforces. Nothing is listed that we do not set, and
 * nothing we set is missing.
 *
 * The French version calls them "temoins", which is the term Canadian
 * privacy policies and the Quebec regulator use, with "cookies" in
 * parentheses at first mention so a reader who only knows the English word
 * is not left guessing.
 */

/** The editorial revision date, formatted per locale by the formatter. */
const LAST_UPDATED = new Date("2026-11-14T00:00:00Z");

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("cookiesTitle"),
    description: t("cookiesDescription"),
    path: "/cookies",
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

export default async function CookiePolicyPage({ params }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);

  const t = await getTranslations("Cookies");
  const format = await getFormatter();

  const lastUpdated = format.dateTime(LAST_UPDATED, {
    dateStyle: "long",
    timeZone: "UTC",
  });

  const linkClass = "text-primary hover:underline";
  const privacyLink = (chunks: React.ReactNode) => (
    <Link href="/privacy" className={linkClass}>
      {chunks}
    </Link>
  );
  const contactLink = (chunks: React.ReactNode) => (
    <Link href="/#contact-section" className={linkClass}>
      {chunks}
    </Link>
  );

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

        <P>{t.rich("intro", { privacy: privacyLink })}</P>

        <H2>{t("whatHeading")}</H2>
        <P>{t("what1")}</P>
        <P>{t("what2")}</P>

        <H2>{t("consentHeading")}</H2>
        <P>{t("consent1")}</P>
        <P>{t("consent2")}</P>

        <H2>{t("withdrawHeading")}</H2>
        <P>{t("withdraw1")}</P>

        <H2>{t("whyHeading")}</H2>
        <P>{t("whyIntro")}</P>
        <UL items={[t("why1"), t("why2"), t("why3"), t("why4")]} />
        <P>{t("whyClosing")}</P>

        <H2>{t("setHeading")}</H2>

        <H3>{t("necessaryHeading")}</H3>
        <P>{t.rich("necessary1", { b: bold })}</P>
        <P>{t.rich("necessary2", { b: bold })}</P>
        <P>{t.rich("necessary3", { b: bold })}</P>

        <H3>{t("analyticsHeading")}</H3>
        <P>{t("analytics1")}</P>
        <P>{t("analytics2")}</P>

        <H2>{t("disablingHeading")}</H2>
        <P>{t("disabling1")}</P>
        <P>{t("disabling2")}</P>

        <H2>{t("changesHeading")}</H2>
        <P>{t("changes1")}</P>

        <H2>{t("contactHeading")}</H2>
        <P>
          {t.rich("contact1", {
            contact: contactLink,
            privacy: privacyLink,
          })}
        </P>
      </main>

      <Footer />
    </div>
  );
}
