import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Advert from "@/components/ui/Advert";
import { HeroSection } from "@/components/pages/home/HeroSection";
import Footer from "@/components/ui/Footer";
import { AboutSection } from "@/components/pages/home/AboutSection";
import { BenefitsSection } from "@/components/pages/home/BenefitsSection";
import { ContactSection } from "@/components/pages/home/ContactSection";
import { HowItWorksStepsSection } from "@/components/pages/home/HowItWorksStepsSection";
import { FaqSection } from "@/components/pages/home/FaqSection";
import { Header } from "@/components/ui/Header";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("homeTitle"),
    description: t("homeDescription"),
    // Empty rather than "/": the locale segment is the path here, so this
    // resolves to /en and /fr.
    path: "",
    keywords: ["jobs for retirees", "veterans", "Canada", "senior employment"],
  });
}

export default async function Home({ params }: Props) {
  const locale = await resolveLocale(params);
  // Required in every page as well as the layout: Next renders them
  // independently, so a page that does not set the locale falls back to
  // dynamic rendering even when its layout did.
  setRequestLocale(locale);

  return (
    // No min-width on the wrapper. It carried min-w-80, which is 20rem and so
    // only 320px at the default text size: with the site's own Large or
    // Extra-large setting the floor rose to 358px and 400px, and the page
    // scrolled sideways on a phone.
    <div className="max-w-[1800px] mx-auto">
      <div className="sticky bg-white top-0 left-0 z-50">
        <Header />
      </div>
      {/* The landmark holds the page and not the navigation above it. It
          used to wrap the header as well, so "Skip to main content" landed
          back on the first nav link and skipped nothing. scroll-mt keeps the
          hero clear of the sticky header. */}
      <main id="main-content" className="scroll-mt-24">
        {/* Identify, persuade, instruct, then ask for a favour.
            "Who it's for" used to sit after the benefits, so the page argued
            its case before the reader knew whether it was talking to them,
            and the research invite split that argument down the middle. */}
        <HeroSection />
        <AboutSection id="about-section" />
        <BenefitsSection />
        <HowItWorksStepsSection />
        <Advert />
        <FaqSection id="faq-section" />
        <ContactSection id="contact-section" />
      </main>
      <Footer />
    </div>
  );
}
