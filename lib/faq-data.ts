import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * The eight questions, in whichever language the page is rendering.
 *
 * The text itself moved into the Faq namespace of the message catalogue (see
 * messages/en.ts) when the site went bilingual. It was never configuration:
 * it is copy, and leaving it here as a constant would have meant the English
 * living in lib/ and the French living in messages/, which is the arrangement
 * that lets the two drift apart.
 *
 * Every answer describes what the product actually does today. The copy this
 * replaced promised premium tiers, mentorship, phone support and a 45+ age
 * rule, none of which exist, and a FAQ that answers with fiction costs more
 * trust than no FAQ at all. That standard applies to both languages.
 *
 * Two readers, two entry points: the home page teaser is a client component
 * and the /faq page is a server component, so there is a hook and an async
 * function over the same eight key pairs.
 */

/** The key pairs, in display order. One place to add a ninth question. */
const FAQ_KEYS = [
  ["q1", "a1"],
  ["q2", "a2"],
  ["q3", "a3"],
  ["q4", "a4"],
  ["q5", "a5"],
  ["q6", "a6"],
  ["q7", "a7"],
  ["q8", "a8"],
] as const;

type QuestionKey = (typeof FAQ_KEYS)[number][0];
type AnswerKey = (typeof FAQ_KEYS)[number][1];

/** For client components (the home page teaser). */
export function useFaqItems(): FaqItem[] {
  const t = useTranslations("Faq");
  return FAQ_KEYS.map(([question, answer]) => ({
    question: t(question as QuestionKey),
    answer: t(answer as AnswerKey),
  }));
}

/** For server components (the /faq page). */
export async function getFaqItems(): Promise<FaqItem[]> {
  const t = await getTranslations("Faq");
  return FAQ_KEYS.map(([question, answer]) => ({
    question: t(question as QuestionKey),
    answer: t(answer as AnswerKey),
  }));
}
