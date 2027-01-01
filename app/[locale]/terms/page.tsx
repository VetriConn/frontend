import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import TermsOutline from "@/components/pages/terms/TermsOutline";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/params";
import { buildPageMetadata } from "@/lib/seo";
import { defaultLocale } from "@/i18n/routing";
import {
  TERMS_EFFECTIVE_DATE,
  TERMS_H3_IDS,
  TERMS_SECTIONS,
  type TermsBlock,
} from "@/lib/terms-content";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("termsTitle"),
    description: t("termsDescription"),
    path: "/terms",
  });
}

/**
 * The terms of service, which until now lived on a public Notion page linked
 * from the footer.
 *
 * Moving them here is not cosmetic. The terms are the document the privacy
 * and cookie policies are read against, they are what the cookie notice and
 * the signup flow point at, and a page we do not control can be edited,
 * moved, or taken down without anybody here noticing. On our own route the
 * text is in version control, so what a reader agreed to on a given date is
 * recoverable from git rather than from Notion's history.
 *
 * The text lives in lib/terms-content.ts. Read the comment at the top of that
 * file before changing anything: it records what was noticed in the source
 * document and left alone deliberately.
 */

/**
 * The contract body is English-only, deliberately.
 *
 * lib/terms-content.ts holds the document VetriConn supplied, transcribed as
 * given, and its own header comment records that changing a legal document
 * is not an engineering decision. Translating one is the same decision: a
 * clause that shifts meaning in translation changes what a reader agreed
 * to, and nobody has reviewed a French version of this text.
 *
 * So the page chrome is translated and the agreement is not. On a non-English
 * locale the reader is told, above the document, that it is in English and
 * that the English version governs, with a route to a person who can walk
 * them through it. When a legal translation exists, add it here and remove
 * the notice.
 */
const LAST_UPDATED = new Date("2026-11-14T00:00:00Z");

const P = ({ children }: { children: React.ReactNode }) => (
  <p className="font-open-sans text-base leading-relaxed text-gray-700 mb-4">
    {children}
  </p>
);

/**
 * Turns email addresses and the one phone number in the document into links,
 * so a reader on a phone can act on a contact detail instead of copying it
 * out by hand. Everything else passes through untouched.
 *
 * Split on a capturing group, so the separators survive and the array
 * alternates text, match, text. Index is a safe key here: the array is
 * derived from a constant string and never reorders.
 */
const EMAIL_OR_PHONE = /([\w.+-]+@[\w-]+\.[\w.]+|1-647-889-9542)/g;

const linkify = (text: string): React.ReactNode => {
  const parts = text.split(EMAIL_OR_PHONE);
  if (parts.length === 1) return text;

  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const href = part.includes("@") ? `mailto:${part}` : `tel:${part.replace(/-/g, "")}`;
    return (
      <a key={i} href={href} className="text-primary hover:underline">
        {part}
      </a>
    );
  });
};

const Block = ({ block, id }: { block: TermsBlock; id?: string }) => {
  if (block.kind === "h3") {
    return (
      <h3
        id={id}
        className="font-lato text-base font-bold text-text mt-6 mb-2 scroll-mt-28"
      >
        {block.text}
      </h3>
    );
  }

  if (block.kind === "ul") {
    return (
      <ul className="mb-4 space-y-2 font-open-sans text-base leading-relaxed text-gray-700">
        {block.items.map((item, i) => (
          <li key={i} className="flex gap-2.5">
            <span
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
              aria-hidden="true"
            />
            <span className="min-w-0">{linkify(item)}</span>
          </li>
        ))}
      </ul>
    );
  }

  return <P>{linkify(block.text)}</P>;
};

export default async function TermsPage({ params }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);

  const t = await getTranslations("Terms");
  const format = await getFormatter();

  const effective = format.dateTime(TERMS_EFFECTIVE_DATE, {
    dateStyle: "long",
    timeZone: "UTC",
  });
  const updated = format.dateTime(LAST_UPDATED, {
    dateStyle: "long",
    timeZone: "UTC",
  });

  // The agreement itself has no translation yet, so say so rather than
  // letting a French reader assume the English they are about to read is a
  // fallback glitch.
  const showEnglishOnlyNotice = locale !== defaultLocale;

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
        <p className="mt-2 mb-6 font-open-sans text-sm text-gray-500">
          {t("effectiveAndUpdated", { effective, updated })}
        </p>

        <P>{t("intro1")}</P>
        <P>
          {t.rich("intro2", {
            privacy: (chunks) => (
              <Link href="/privacy" className={linkClass}>
                {chunks}
              </Link>
            ),
            cookies: (chunks) => (
              <Link href="/cookies" className={linkClass}>
                {chunks}
              </Link>
            ),
          })}
        </P>

        {showEnglishOnlyNotice && (
          <aside
            // lang="en" is wrong for the notice itself, which is French, but
            // right for everything after it. The document below carries the
            // attribute instead, so a screen reader switches voice at the
            // point the language actually changes.
            className="my-8 rounded-xl border border-amber-200 bg-amber-50 p-5 font-open-sans text-base leading-relaxed text-amber-900"
            role="note"
          >
            {t("englishOnlyNotice")}
          </aside>
        )}

        {/* Generated from the same constant the sections render from, so a
            renamed or reordered section cannot leave a dead link behind.
            Hidden from xl up, where the floating outline takes over: two
            contents lists on one screen is one too many, and this one only
            names the six sections. */}
        <nav
          aria-label={t("contentsHeading")}
          className="mt-8 rounded-xl bg-[#f7f7f7] p-5 md:p-6 xl:hidden"
        >
          <h2 className="font-lato text-sm font-bold uppercase tracking-wide text-gray-500">
            {t("contentsHeading")}
          </h2>
          <ol className="mt-3 space-y-2">
            {TERMS_SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="font-open-sans text-base leading-relaxed text-gray-700 hover:text-primary hover:underline"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/*
          lang="en" on the wrapper, not on the page. The agreement is English
          whatever locale the chrome is in, and marking it tells a screen
          reader to read it with an English voice instead of pronouncing it
          as French, which is unintelligible.
        */}
        <div lang={defaultLocale}>
          {TERMS_SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-28">
              <h2 className="font-lato text-xl font-bold text-text mt-12 mb-3">
                {section.title}
              </h2>
              {section.blocks.map((block, i) => (
                <Block
                  key={i}
                  block={block}
                  id={TERMS_H3_IDS[`${section.id}:${i}`]}
                />
              ))}
            </section>
          ))}
        </div>

        <hr className="mt-12 border-gray-200" />
        <p className="mt-6 font-open-sans text-sm leading-relaxed text-gray-500">
          {t.rich("footerQuestions", {
            contact: (chunks) => (
              <Link href="/#contact-section" className={linkClass}>
                {chunks}
              </Link>
            ),
            phone: (chunks) => (
              <a href="tel:16478899542" className={linkClass}>
                {chunks}
              </a>
            ),
            email: (chunks) => (
              <a
                href="mailto:accessibility@VetriConn.com"
                className={linkClass}
              >
                {chunks}
              </a>
            ),
          })}
        </p>
      </main>

      <TermsOutline />

      <Footer />
    </div>
  );
}
