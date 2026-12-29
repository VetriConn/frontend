import Eyebrow from "@/components/ui/Eyebrow";
import Reveal from "@/components/ui/Reveal";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

/** The three images, which do not change with language. */
const BENEFIT_IMAGES = [
  "/images/jobs_hero3.jpg",
  "/images/hero/8.jpg",
  "/images/hero/5.jpg",
] as const;

interface BenefitsSectionProps {
  id?: string;
}

/**
 * The `benefits` array that used to head this file is now three numbered
 * groups of keys in the Home namespace. Numbered rather than a list, because
 * the catalogue is typed from messages/en.ts and a fixed set of keys is what
 * makes a missing French entry a compile error.
 */
export const BenefitsSection = async ({ id }: BenefitsSectionProps) => {
  const t = await getTranslations("Home");

  const benefits = [
    {
      title: t("benefit1Title"),
      description: t("benefit1Body"),
      imageAlt: t("benefit1ImageAlt"),
      image: BENEFIT_IMAGES[0],
    },
    {
      title: t("benefit2Title"),
      description: t("benefit2Body"),
      imageAlt: t("benefit2ImageAlt"),
      image: BENEFIT_IMAGES[1],
    },
    {
      title: t("benefit3Title"),
      description: t("benefit3Body"),
      imageAlt: t("benefit3ImageAlt"),
      image: BENEFIT_IMAGES[2],
    },
  ];

  return (
    <section
      id={id}
      className="py-20 md:py-28 bg-white mobile:py-14 relative overflow-hidden"
      aria-labelledby="benefits-heading"
    >
      {/* Decorative dots */}

      <div className="max-w-[1600px] mx-auto px-[5%] md:px-10 lg:px-14 relative z-10">
        {/* Headline */}
        <Reveal className="text-center max-w-3xl mx-auto mb-16 mobile:mb-10">
          <Eyebrow>{t("benefitsEyebrow")}</Eyebrow>
          <h2 id="benefits-heading" className="heading-1 mb-5 mobile:mb-4">
            {t("benefitsHeadlinePrefix")}{" "}
            <span className="text-primary">
              {t("benefitsHeadlineHighlight")}
            </span>
            .
          </h2>
          <p className="body-text text-lg mobile:text-base">
            {t("benefitsBody")}
          </p>
        </Reveal>

        {/* Benefit rows, alternating image and text */}
        <div className="flex flex-col gap-10 md:gap-14 w-full">
          {benefits.map((benefit, idx) => {
            const isReversed = idx % 2 !== 0;
            return (
              <Reveal
                as="article"
                key={idx}
                index={idx}
                className={`group grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-10 lg:gap-16 items-center ${isReversed ? "direction-rtl" : ""}`}
              >
                {/* Image */}
                <div
                  className={`relative w-full aspect-[16/10] lg:aspect-[5/4] rounded-2xl overflow-hidden shadow-md transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0 order-2 ${isReversed ? "lg:order-2" : "lg:order-1"}`}
                >
                  <Image
                    src={benefit.image}
                    alt={benefit.imageAlt}
                    fill
                    className="object-cover w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                    sizes="(max-width: 66.25em) 100vw, 50vw"
                    loading={idx === 0 ? "eager" : "lazy"}
                  />
                </div>

                {/* Text */}
                <div
                  className={`text-center lg:text-left order-1 ${isReversed ? "lg:order-1" : "lg:order-2"}`}
                >
                  {/* max-w-[20ch] rather than the old [20ch] on a tighter
                      measure: the French titles run longer than the English
                      ("Un seul profil, toutes vos candidatures"), and a
                      measure set for English wrapped them to three lines. */}
                  <h3 className="font-lato text-xl md:text-[1.75rem] font-bold text-text mb-3 leading-[1.15] tracking-[-0.01em] max-w-[24ch] mx-auto lg:mx-0">
                    {benefit.title}
                  </h3>
                  <p className="font-open-sans text-base md:text-lg text-text-muted leading-relaxed m-0 max-w-[46ch] mx-auto lg:mx-0">
                    {benefit.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
