import BrushUnderline from "@/components/ui/BrushUnderline";
import Eyebrow from "@/components/ui/Eyebrow";
import { HiOutlineArrowRight } from "react-icons/hi2";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { getFaqItems } from "@/lib/faq-data";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/params";

// ── Page ─────────────────────────────────────────────────────────────

/**
 * No longer a client component. It was marked "use client" but holds no
 * state and no handlers, so the eight questions can be rendered on the
 * server and the page prerenders in both languages with no FAQ copy in the
 * client bundle. The accordion on the home page is the interactive one.
 */
export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);

  const t = await getTranslations("Faq");
  const tCommon = await getTranslations("Common");
  const faqs = await getFaqItems();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Navbar */}
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>

      {/* The skip link's target. Everything between the navigation and the
          footer is the page, so it all sits in the landmark; this page had
          none, and "Skip to main content" pointed at an id that was not
          there. scroll-mt keeps the first line clear of the sticky header. */}
      <main id="main-content" className="flex-1 scroll-mt-24">
        {/* ─── Hero Section ─────────────────────────────────────────── */}
        <section className="px-[5%] md:px-6 pt-16 pb-12 bg-white mobile:pt-10 mobile:pb-8">
          <div className="max-w-[1600px] mx-auto md:px-4 lg:px-8">
            <div className="max-w-2xl">
              <Eyebrow>{t("eyebrow")}</Eyebrow>
              <h1 className="heading-1 mb-5 mobile:mb-4">
                {t("headingPrefix")}{" "}
                <BrushUnderline>{t("headingHighlight")}</BrushUnderline>
              </h1>
              <p className="body-text text-lg mobile:text-base leading-relaxed mb-6">
                {t("intro")}
              </p>
              <Link
                href="/#contact-section"
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3.5 px-8 min-h-[52px] rounded-full transition-colors shadow-sm group no-underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
              >
                {tCommon("contactUs")}
                <HiOutlineArrowRight className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* ─── FAQ Grid ─────────────────────────────────────────────── */}
        <section className="px-[5%] md:px-6 py-16 bg-white mobile:py-10">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              {faqs.map((faq, idx) => (
                <article key={idx} className="group flex items-start gap-4">
                  {/* A quiet marker in the theme's own vocabulary (the meta-list
                      dot), not a per-question glyph from an icon kit. */}
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60 transition-colors duration-300 group-hover:bg-primary motion-reduce:transition-none"
                  />
                  <div>
                    <h3 className="font-lato text-base font-bold text-text mb-2 leading-snug">
                      {faq.question}
                    </h3>
                    <p className="font-open-sans text-sm md:text-base text-text-muted leading-relaxed m-0">
                      {faq.answer}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Divider ──────────────────────────────────────────────── */}
        <div className="max-w-7xl mx-auto px-[5%] md:px-6">
          <hr className="border-gray-200" />
        </div>

        {/* ─── CTA Banner ───────────────────────────────────────────── */}
        <section className="py-16 bg-white mobile:py-12">
          <div className="max-w-7xl mx-auto px-[5%] md:px-6 text-center">
            <h2 className="font-lato text-xl md:text-3xl font-bold text-text mb-4 mobile:mb-3">
              {t("stillHaveQuestions")}
            </h2>
            <p className="font-open-sans text-lg text-text-muted max-w-xl mx-auto mb-8 mobile:text-base mobile:mb-6 leading-relaxed">
              {t("stillHaveQuestionsBody")}
            </p>
            <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-6">
              <Link
                href="/#contact-section"
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3.5 px-8 min-h-[52px] rounded-full transition-colors shadow-sm group no-underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
              >
                {tCommon("contactUs")}
                <HiOutlineArrowRight className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45" aria-hidden="true" />
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 text-primary font-semibold hover:text-primary-hover transition-all group"
              >
                {t("createAccount")}
                <HiOutlineArrowRight className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
