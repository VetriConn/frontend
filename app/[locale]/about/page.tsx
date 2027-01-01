"use client";

import Image from "next/image";
import { HiOutlineArrowRight } from "react-icons/hi2";
import { useTranslations } from "next-intl";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import DottedBox from "@/public/images/dotted_box.svg";
import Eyebrow from "@/components/ui/Eyebrow";
import { Link } from "@/i18n/navigation";

// ── Decorative Images ────────────────────────────────────────────────

// Paths only. The alt text is copy and lives in the About namespace.
const HERO_IMAGES = [
  "/images/hero/2.jpg",
  "/images/hero/3.jpg",
  "/images/hero/8.jpg",
] as const;

// ── Page ─────────────────────────────────────────────────────────────

/**
 * The commitments list and the three benefit cards used to be constants at
 * the top of this file. They are copy, so they moved into the About
 * namespace of the message catalogue when the site went bilingual, and the
 * benefit copy is shared with the home page rather than duplicated: the
 * titles and bodies come from the Home namespace, which is where the same
 * three claims are already stated.
 */
export default function AboutPage() {
  const t = useTranslations("About");
  const tHome = useTranslations("Home");
  const tCommon = useTranslations("Common");

  const commitments = [
    t("commitment1"),
    t("commitment2"),
    t("commitment3"),
  ];

  // The same three propositions as the home page, so there is one source for
  // the wording and the two pages cannot drift apart.
  const benefits: Array<{
    title: string;
    description: string;
    cta: string;
    href: "/signup" | "/jobs";
  }> = [
    {
      title: tHome("benefit1Title"),
      description: tHome("benefit1Body"),
      cta: tCommon("getStarted"),
      href: "/signup",
    },
    {
      title: tHome("benefit2Title"),
      description: tHome("benefit2Body"),
      cta: tCommon("learnMore"),
      href: "/jobs",
    },
    {
      title: tHome("benefit3Title"),
      description: tHome("benefit3Body"),
      cta: tCommon("browseJobs"),
      href: "/jobs",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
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
        <section className="px-[5%] md:px-6 py-4 pb-16 bg-white relative overflow-hidden mobile:px-[5%] mobile:py-1.5 mobile:pb-8">
          {/* Decorative dots */}
          <div
            className="absolute top-10 left-[8%] w-3 h-3 rounded-full bg-amber-400 opacity-70"
            aria-hidden="true"
          />
          <div
            className="absolute top-28 left-[3%] w-2 h-2 rounded-full bg-primary opacity-50"
            aria-hidden="true"
          />
          <div
            className="absolute bottom-20 left-[12%] w-2.5 h-2.5 rounded-full bg-primary opacity-40"
            aria-hidden="true"
          />
          <div
            className="absolute top-16 right-[5%] w-2 h-2 rounded-full bg-amber-400 opacity-50"
            aria-hidden="true"
          />
          <div
            className="absolute bottom-12 right-[8%] w-3 h-3 rounded-full bg-primary opacity-50"
            aria-hidden="true"
          />
          <div
            className="absolute top-[50%] right-[2%] w-2 h-2 rounded-full bg-pink-400 opacity-40"
            aria-hidden="true"
          />

          {/* Anchored to the section, not the column. At -left-[150px] the grid
              clipped against overflow-hidden, the bug fixed on home and /jobs. */}
          <DottedBox
            className="absolute top-6 left-6 lg:left-10 z-0 w-24 lg:w-28 h-auto pointer-events-none hidden md:block"
            aria-hidden="true"
          />

          <div className="flex items-center justify-between gap-8 relative max-w-[1600px] mx-auto p-8 md:px-10 lg:px-14 mobile:flex-col mobile:text-center mobile:gap-6 mobile:mt-4 mobile:p-4 mobile:pt-8">
            {/* Left: text */}
            <div className="flex-[0_0_45%] max-w-[500px] relative mobile:flex-none mobile:w-full mobile:mx-auto mobile:max-w-full">
              <h1 className="heading-1 mb-6 mobile:mb-4">
                {t("headingPrefix")}{" "}
                <span className="text-primary">{t("headingBrand")}</span>
              </h1>
              <p className="font-open-sans text-subtitle text-text-muted mb-2 max-w-[90%] text-base mobile:text-sm mobile:mb-2 mobile:max-w-full leading-relaxed">
                {t("intro")}
              </p>

              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3.5 px-8 min-h-[52px] rounded-full transition-colors shadow-sm group no-underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 mt-4"
              >
                {tCommon("getStarted")}
                <HiOutlineArrowRight className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45" aria-hidden="true" />
              </Link>
            </div>

            {/* Right: image collage */}
            <div className="relative flex-[0_0_auto] w-[650px] max-w-[650px] h-[455px] mobile:flex-none mobile:w-full mobile:max-w-full mobile:h-[300px]">
              <DottedBox
                className="absolute -bottom-[30px] -right-[70px] z-[3] w-[100px] h-auto pointer-events-none"
                aria-hidden="true"
              />

              {/* Maple leaf watermark */}
              <div
                className="absolute bottom-2 right-2 w-[100px] h-[100px] rounded-lg bg-[url('/favicon.svg')] bg-no-repeat bg-center bg-contain z-[1] opacity-80 mobile:hidden"
                aria-hidden="true"
              />

              <div className="absolute left-0 top-0 w-[48%] h-[55%] -rotate-3 rounded-2xl overflow-hidden shadow-lg z-[3]">
                <Image
                  src={HERO_IMAGES[0]}
                  alt={t("heroAlt1")}
                  fill
                  className="object-cover w-full h-auto"
                  sizes="(max-width: 768px) 50vw, 25vw"
                  priority
                />
              </div>
              <div className="absolute right-0 top-2 w-[48%] h-[55%] rotate-3 rounded-2xl overflow-hidden shadow-lg z-[4]">
                <Image
                  src={HERO_IMAGES[1]}
                  alt={t("heroAlt2")}
                  fill
                  className="object-cover w-full h-auto"
                  sizes="(max-width: 768px) 50vw, 25vw"
                  priority
                />
              </div>
              <div className="absolute left-[15%] bottom-0 w-[52%] h-[50%] rotate-2 rounded-2xl overflow-hidden shadow-lg z-[5]">
                <Image
                  src={HERO_IMAGES[2]}
                  alt={t("heroAlt3")}
                  fill
                  className="object-cover w-full h-auto"
                  sizes="(max-width: 768px) 80vw, 30vw"
                  priority
                />
              </div>

              <div
                className="absolute -right-3 top-[45%] w-4 h-4 rounded-full bg-amber-400 z-[6]"
                aria-hidden="true"
              />
              <div
                className="absolute left-[45%] bottom-[42%] w-3 h-3 rounded-full bg-primary z-[6]"
                aria-hidden="true"
              />
              <div
                className="absolute -left-4 top-[35%] w-2.5 h-2.5 rounded-full bg-pink-400 opacity-60 z-[6]"
                aria-hidden="true"
              />
              <div
                className="absolute right-[20%] -top-3 w-2 h-2 rounded-full bg-primary opacity-50 z-[6]"
                aria-hidden="true"
              />
            </div>
          </div>
        </section>

        {/* ─── Mission Section ──────────────────────────────────────── */}
        <section className="py-20 bg-white relative overflow-hidden mobile:py-14">
          <div className="max-w-[1600px] mx-auto px-[5%] md:px-10 lg:px-14">
            {/* Two-column: text left, image right */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-16 items-center">
              {/* Left: text */}
              <div className="relative">
                <DottedBox
                  className="absolute -top-6 -left-10 w-16 h-auto pointer-events-none opacity-40 mobile:hidden"
                  aria-hidden="true"
                />
                <Eyebrow>{t("missionEyebrow")}</Eyebrow>
                <h2 className="heading-2 mb-6">
                  {t("missionHeadlinePrefix")}{" "}
                  <span className="text-primary">
                    {t("missionHeadlineHighlight")}
                  </span>
                </h2>
                <p className="body-text text-lg mobile:text-base leading-relaxed mb-6">
                  {t("missionBody")}
                </p>
                <p className="meta-list flex flex-wrap items-center gap-y-1 text-[0.8125rem] font-semibold uppercase tracking-[0.08em] text-gray-500">
                  {[
                    tCommon("partTime"),
                    tCommon("fullTime"),
                    tCommon("volunteer"),
                  ].map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </p>
              </div>

              {/* Right: image */}
              <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden shadow-lg mobile:aspect-[16/10]">
                <Image
                  src="/images/hero/7.jpg"
                  alt={t("missionImageAlt")}
                  fill
                  className="object-cover w-full h-auto"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ─── Commitments Section ──────────────────────────────────── */}
        <section className="py-20 bg-gray-light relative overflow-hidden mobile:py-14">
          <div className="max-w-[1600px] mx-auto px-[5%] md:px-10 lg:px-14">
            {/* Two-column: image left, text right */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-16 items-center">
              {/* Left: image */}
              <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden shadow-lg mobile:order-2 mobile:aspect-[16/10]">
                <Image
                  src="/images/hero/1.jpg"
                  alt={t("commitmentImageAlt")}
                  fill
                  className="object-cover w-full h-auto"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  loading="lazy"
                />
              </div>

              {/* Right: text */}
              <div className="relative mobile:order-1">
                <Eyebrow>{t("commitmentEyebrow")}</Eyebrow>
                <h2 className="heading-2 mb-6">
                  {t("commitmentHeadlinePrefix")}{" "}
                  <span className="text-primary">
                    {t("commitmentHeadlineHighlight")}
                  </span>
                </h2>
                <div className="flex flex-col gap-4">
                  {commitments.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3.5 font-open-sans text-base text-text-muted leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60"
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
                <p className="font-open-sans text-base text-text-muted leading-relaxed mt-6 pt-6 border-t border-gray-200">
                  {t("commitmentClosing")}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Benefits Section ─────────────────────────────────────── */}
        <section className="py-20 bg-white relative overflow-hidden mobile:py-14">
          {/* Decorative dots */}
          <div
            className="absolute top-10 left-[5%] w-3 h-3 rounded-full bg-primary opacity-40"
            aria-hidden="true"
          />
          <div
            className="absolute top-20 right-[6%] w-2.5 h-2.5 rounded-full bg-amber-400 opacity-50"
            aria-hidden="true"
          />
          <div
            className="absolute bottom-14 left-[8%] w-2 h-2 rounded-full bg-amber-400 opacity-40"
            aria-hidden="true"
          />
          <div
            className="absolute bottom-20 right-[4%] w-3 h-3 rounded-full bg-primary opacity-30"
            aria-hidden="true"
          />

          <div className="max-w-[1600px] mx-auto px-[5%] md:px-10 lg:px-14 relative z-10">
            <div className="text-center max-w-3xl mx-auto mb-14 mobile:mb-10">
              <Eyebrow>{t("benefitsEyebrow")}</Eyebrow>
              <h2 className="heading-1 mb-5 mobile:mb-4">
                {t("benefitsHeadlinePrefix")}{" "}
                <span className="text-primary">
                  {t("benefitsHeadlineHighlight")}
                </span>
              </h2>
              <p className="body-text text-lg mobile:text-base">
                {t("benefitsBody")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {benefits.map((benefit, idx) => (
                <article key={idx} className="group flex flex-col">
                  {/* Grows toward half the column when the card is hovered,
                      width only, so nothing around it shifts. */}
                  <span
                    aria-hidden="true"
                    className="block mb-5 h-1 w-10 rounded-full bg-primary/70 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-1/2 motion-reduce:transition-none"
                  />
                  <h3 className="heading-3 mb-3">
                    {benefit.title}
                  </h3>
                  <p className="font-open-sans text-sm md:text-base text-text-muted leading-relaxed mb-5 flex-1">
                    {benefit.description}
                  </p>
                  <Link
                    href={benefit.href}
                    className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:text-red-700 transition-all font-open-sans group"
                  >
                    {benefit.cta}
                    <HiOutlineArrowRight
                      className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45"
                      aria-hidden="true"
                    />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ─── CTA Banner ───────────────────────────────────────────── */}
        <section className="py-16 bg-gray-light mobile:py-12">
          <div className="max-w-[1600px] mx-auto px-[5%] md:px-10 lg:px-14 text-center">
            <h2 className="heading-1 mb-4 mobile:mb-3">
              {t("ctaHeadlinePrefix")}{" "}
              <span className="text-primary">{t("ctaHeadlineHighlight")}</span>?
            </h2>
            <p className="body-text text-lg max-w-2xl mx-auto mb-8 mobile:text-base mobile:mb-6">
              {t("ctaBody")}
            </p>
            <div className="flex items-center justify-center">
              {/* No whitespace-nowrap, unlike the site's other pill buttons.
                  This label is the longest of them ("Create your free
                  account", and longer in French), and the button is sized in
                  rem: held on one line it was wider than a 320px phone once
                  the reader chose larger text, and the page scrolled sideways.
                  It wraps to a second line only when it has to. */}
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white text-center font-semibold py-3.5 px-8 min-h-[52px] rounded-full transition-colors shadow-sm group no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
              >
                {t("ctaButton")}
                <HiOutlineArrowRight
                  className="w-4 h-4 md:w-5 md:h-5 shrink-0 transition-transform group-hover:-rotate-45"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
