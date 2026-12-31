import { getTranslations } from "next-intl/server";
import Eyebrow from "@/components/ui/Eyebrow";
import BrushUnderline from "@/components/ui/BrushUnderline";

/**
 * The band at the top of the events list.
 *
 * Its own component because two files render it: the page, and the route's
 * loading state. The skeleton used to leave it out, so a navigation to this
 * page drew the card grid a whole hero higher than it would end up and then
 * pushed it down when the real page arrived. A skeleton only prevents a jump
 * if it is the same height as what replaces it, and the surest way to keep
 * two things the same height is for them to be one thing.
 *
 * Deliberately lighter than the job board's hero: events are a secondary
 * surface and do not need a photo collage.
 *
 * The side padding sits on the inner container, and is the same padding
 * <main> uses below it. It used to sit on the section, which centred this
 * text 24px to the left of the content column at desktop widths: two
 * containers of the same max width, one padded and one not.
 */
export default async function EventsHero() {
  const t = await getTranslations("Events");

  return (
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
  );
}
