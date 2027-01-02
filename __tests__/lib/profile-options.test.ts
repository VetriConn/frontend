/**
 * The two lists the sign-up wizard offers, named in the reader's language.
 *
 * The stored values are English strings ("Government & Public
 * Administration", "3-5 years"). They are the wire contract and stay as they
 * are. The sign-up page is published in both languages, and it showed the
 * English names of all twenty-one values on the French page, because the
 * names lived only beside the values.
 *
 * The translators are next-intl's own over the shipped catalogues, with an
 * onError that throws, so a missing name cannot pass as its own key.
 */
import { createTranslator } from "next-intl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import {
  EXPERIENCE_LEVEL_KEYS,
  INDUSTRY_OPTION_KEYS,
  localizedExperienceLevels,
  localizedIndustryOptions,
  type SignupOptionTranslator,
} from "@/lib/profile-options";

const onError = (error: Error) => {
  throw error;
};
const tEn: SignupOptionTranslator = createTranslator({
  locale: "en",
  messages: en,
  namespace: "Signup",
  onError,
});
const tFr: SignupOptionTranslator = createTranslator({
  locale: "fr",
  messages: fr,
  namespace: "Signup",
  onError,
});

const INDUSTRIES = [
  "Government & Public Administration",
  "Defence & Military",
  "Healthcare & Medical",
  "Information Technology",
  "Engineering",
  "Logistics & Supply Chain",
  "Education & Training",
  "Construction & Trades",
  "Finance & Accounting",
  "Law Enforcement & Security",
  "Transportation",
  "Telecommunications",
  "Manufacturing",
  "Non-profit & Community",
  "Other",
];
const SPANS = [
  "0-2 years",
  "3-5 years",
  "6-10 years",
  "11-15 years",
  "16-20 years",
  "20+ years",
];

const values = (options: { value: string }[]) => options.map((o) => o.value);
const labels = (options: { label: string }[]) => options.map((o) => o.label);

describe("the sign-up option lists", () => {
  it("keeps the stored values and their order in both languages", () => {
    // The wire contract: these strings are what a profile holds.
    for (const t of [tEn, tFr]) {
      expect(values(localizedIndustryOptions(t))).toEqual(INDUSTRIES);
      expect(values(localizedExperienceLevels(t))).toEqual(SPANS);
    }
  });

  it("has a catalogue name for every value", () => {
    expect(Object.keys(INDUSTRY_OPTION_KEYS)).toEqual(INDUSTRIES);
    expect(Object.keys(EXPERIENCE_LEVEL_KEYS)).toEqual(SPANS);
  });

  it("names every value in English", () => {
    expect(labels(localizedIndustryOptions(tEn))).toEqual(INDUSTRIES);
    expect(labels(localizedExperienceLevels(tEn))).toEqual([
      "0 to 2 years",
      "3 to 5 years",
      "6 to 10 years",
      "11 to 15 years",
      "16 to 20 years",
      "20+ years",
    ]);
  });

  it("names the industries in French", () => {
    const french = localizedIndustryOptions(tFr);
    const nameOf = (value: string) =>
      french.find((option) => option.value === value)?.label;

    expect(nameOf("Government & Public Administration")).toBe(
      "Gouvernement et administration publique",
    );
    expect(nameOf("Defence & Military")).toBe("Défense et forces armées");
    expect(nameOf("Other")).toBe("Autre");
    // None is left as its English name.
    for (const option of french) {
      expect(option.label).not.toBe(
        option.value,
      );
    }
  });

  it("names the spans of experience in French", () => {
    expect(labels(localizedExperienceLevels(tFr))).toEqual([
      "0 à 2 ans",
      "3 à 5 ans",
      "6 à 10 ans",
      "11 à 15 ans",
      "16 à 20 ans",
      "Plus de 20 ans",
    ]);
  });

  it("writes no dash into a label a member reads", () => {
    for (const label of [
      ...[tEn, tFr].flatMap((t) => [
        ...labels(localizedExperienceLevels(t)),
        ...labels(localizedIndustryOptions(t)),
      ]),
    ]) {
      expect(label).not.toMatch(/[\u2013\u2014]/);
    }
  });
});
