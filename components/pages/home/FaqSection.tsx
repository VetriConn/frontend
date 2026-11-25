"use client";
import Reveal from "@/components/ui/Reveal";
import Eyebrow from "@/components/ui/Eyebrow";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Accordion } from "@/components/ui/Accordion";
import { HiOutlineArrowRight, HiOutlineChevronDown } from "react-icons/hi2";
import { Link } from "@/i18n/navigation";
import { useFaqItems } from "@/lib/faq-data";

interface FaqSectionProps {
  id?: string;
}

export const FaqSection = ({ id }: FaqSectionProps) => {
  const t = useTranslations("Home");
  // Show only the first 4 FAQs on the home page.
  const homeFaqs = useFaqItems().slice(0, 4);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const handleToggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      className="w-full bg-white py-20 md:py-28 mobile:py-14 relative overflow-hidden"
      id={id}
    >
      {/* Decorative dots */}

      <div className="max-w-[1600px] mx-auto px-[5%] md:px-10 lg:px-14 relative z-10">
        <Reveal className="text-center mb-10 mobile:mb-6">
          <Eyebrow>{t("faqEyebrow")}</Eyebrow>
          <h2 className="heading-1">
            {t("faqHeadlinePrefix")}{" "}
            <span className="text-primary">{t("faqHeadlineHighlight")}</span>.
          </h2>
        </Reveal>

        <div className="w-full max-w-4xl mx-auto flex flex-col gap-5 mobile:gap-4">
          {homeFaqs.map((faq, idx) => (
            <Reveal key={idx} index={idx}>
              <Accordion
                className="bg-gray-50 rounded-2xl border border-gray-100 shadow-sm p-0 w-full hover:shadow-md"
                title={faq.question}
                symbol={<HiOutlineChevronDown className="w-4 h-4" />}
                content={faq.answer}
                open={openIndex === idx}
                onToggle={() => handleToggle(idx)}
              />
            </Reveal>
          ))}
        </div>

        {/* See More link */}
        <div className="text-center mt-10">
          <Link
            href="/faq"
            className="inline-flex items-center gap-2 min-h-[44px] px-2 text-primary font-semibold font-open-sans text-lg hover:text-primary-hover transition-colors no-underline"
          >
            {t("faqSeeAll")}
            <HiOutlineArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
};
