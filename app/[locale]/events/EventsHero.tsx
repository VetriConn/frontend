import { getTranslations } from "next-intl/server";
import ListHero from "@/components/ui/ListHero";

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
 * The markup itself is ListHero, which the news list and the community hub
 * share: all three had it as a copy, with the same alignment fault in each.
 */
export default async function EventsHero() {
  const t = await getTranslations("Events");

  return (
    <ListHero
      eyebrow={t("heroEyebrow")}
      lead={t("heroHeadlineLead")}
      underline={t("heroHeadlineUnderline")}
      body={t("heroBody")}
    />
  );
}
