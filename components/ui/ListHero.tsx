import Eyebrow from "@/components/ui/Eyebrow";
import BrushUnderline from "@/components/ui/BrushUnderline";

/**
 * The band at the top of a list page: eyebrow, heading with one underlined
 * phrase, a sentence of body.
 *
 * Events, news and the community hub each carried a copy of this markup, and
 * all three copies had the same fault, because the second and third were
 * made from the first: the section padded itself around an unpadded
 * container, which set the heading 24px to the left of the content under it
 * at desktop widths and 2.75px to the right on a phone. Three copies of one
 * mistake is the argument for one component.
 *
 * The side padding sits on the inner container and is the same padding the
 * page's <main> uses below it, so the two share a left edge. Keep them the
 * same: max-w-5xl mx-auto px-4 sm:px-6.
 *
 * Deliberately lighter than the job board's hero. These are secondary
 * surfaces and do not need a photo collage.
 *
 * It takes its words as props rather than a namespace, so it has no opinion
 * about where they come from, and a route's loading state can render the
 * same band the page will: a skeleton only prevents a jump if it is the same
 * height as what replaces it.
 */
const ListHero = ({
  eyebrow,
  lead,
  underline,
  body,
}: {
  eyebrow: string;
  /** The part of the heading before the underlined phrase. */
  lead: string;
  underline: string;
  body: string;
}) => (
  <section className="py-10 bg-white mobile:py-6">
    <div className="max-w-5xl mx-auto px-4 sm:px-6">
      <Eyebrow className="mb-1.5">{eyebrow}</Eyebrow>
      <h1 className="heading-1 mb-4 mobile:mb-3">
        {lead} <BrushUnderline>{underline}</BrushUnderline>
      </h1>
      <p className="body-text text-base mobile:text-sm max-w-2xl">{body}</p>
    </div>
  </section>
);

export default ListHero;
