import Eyebrow from "@/components/ui/Eyebrow";
import Reveal from "@/components/ui/Reveal";
import Image from "next/image";
import { HiOutlineArrowRight } from "react-icons/hi2";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

const aboutImage = {
  src: "/images/hero/1.jpg",
};

interface AboutSectionProps {
  id?: string;
}

/**
 * The copy that used to sit in an `aboutContent` constant at the top of this
 * file now lives in the Home namespace of the message catalogue. It was
 * always copy rather than configuration; keeping it here would have meant
 * one of the two languages living in a different place from the other.
 */
export const AboutSection = async ({ id }: AboutSectionProps) => {
  const t = await getTranslations("Home");
  const tCommon = await getTranslations("Common");

  const features = [
    tCommon("partTime"),
    tCommon("fullTime"),
    tCommon("volunteer"),
  ];

  return (
    <section
      id={id}
      className="py-20 md:py-28 bg-gray-bg relative overflow-hidden mobile:py-14"
      aria-labelledby="about-heading"
    >
      <div className="max-w-[1600px] mx-auto px-[5%] md:px-10 lg:px-14 relative">
        {/* One image, one column of copy. Left-aligned to match the hero rather
            than centring a second reading axis on the same page. */}
        <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-8 lg:gap-16">
          <Reveal className="group relative w-full aspect-[16/10] lg:aspect-[4/3] rounded-2xl overflow-hidden shadow-lg order-2 lg:order-1">
            <Image
              src={aboutImage.src}
              alt={t("aboutImageAlt")}
              fill
              className="object-cover w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              sizes="(max-width: 56.25em) 100vw, 50vw"
              loading="lazy"
            />
          </Reveal>

          <Reveal
            index={1}
            className="order-1 lg:order-2 text-center lg:text-left"
          >
            <Eyebrow>{t("aboutEyebrow")}</Eyebrow>
            <h2 id="about-heading" className="heading-1 mb-5 mobile:mb-4">
              {t("aboutHeadlinePrefix")}{" "}
              <span className="text-primary italic font-[var(--font-outfit)]">
                {t("aboutHeadlineHighlight")}
              </span>
            </h2>

            <p className="body-text text-lg leading-relaxed mb-7 mobile:text-base mobile:mb-6 max-w-[46ch] mx-auto lg:mx-0">
              {t("aboutBody")}
            </p>

            {/* The tracked line the hero uses. The tick pills were the pattern
                rejected there, and two treatments for one idea is one too
                many. */}
            <p className="meta-list mb-8 flex flex-wrap items-center justify-center lg:justify-start gap-y-1 text-[0.8125rem] font-semibold uppercase tracking-[0.08em] text-gray-500">
              {features.map((feature) => (
                <span key={feature}>{feature}</span>
              ))}
            </p>

            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3.5 px-8 rounded-full transition-colors shadow-sm group no-underline"
            >
              {tCommon("browseJobs")}
              <HiOutlineArrowRight
                className="w-4 h-4 md:w-5 md:h-5 transition-transform group-hover:-rotate-45"
                aria-hidden="true"
              />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
