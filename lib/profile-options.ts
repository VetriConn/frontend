/**
 * Profile dropdown vocabularies, deliberately zod-free: importing them from
 * lib/validation dragged the whole zod schema graph into any route that just
 * needed dropdown options (the profile page's chunk shrank measurably).
 */

import type { Messages } from "@/messages/en";

// ─── The translated names ────────────────────────────────────────────────────

/*
  The two lists below are keyed by the value stored on a profile: the wire
  contract, which does not change. The NAME of each value comes from the
  Signup namespace of the message catalogues. This is the pattern
  lib/event-fields.ts uses, and for the same reason: a value such as
  "Government & Public Administration" cannot be a catalogue key itself, so
  each one is mapped to the key its name is filed under.

  The order of the entries is the order a dropdown offers them in. It is the
  curated one (the sectors this audience most often comes from first, "Other"
  last), not an alphabetical one, so it is the same in both languages.

  The import is `import type`, so it is erased at compile time and the
  catalogue does not follow this module into a dashboard bundle.
*/
type SignupKey = Extract<keyof Messages["Signup"], string>;

/** The `Signup` catalogue key for each industry a profile can state. */
export const INDUSTRY_OPTION_KEYS: Record<string, SignupKey> = {
  "Government & Public Administration": "industryGovernment",
  "Defence & Military": "industryDefence",
  "Healthcare & Medical": "industryHealthcare",
  "Information Technology": "industryInformationTechnology",
  Engineering: "industryEngineering",
  "Logistics & Supply Chain": "industryLogistics",
  "Education & Training": "industryEducation",
  "Construction & Trades": "industryConstruction",
  "Finance & Accounting": "industryFinance",
  "Law Enforcement & Security": "industryLawEnforcement",
  Transportation: "industryTransportation",
  Telecommunications: "industryTelecommunications",
  Manufacturing: "industryManufacturing",
  "Non-profit & Community": "industryNonProfit",
  Other: "industryOther",
};

/** The `Signup` catalogue key for each span of experience. */
export const EXPERIENCE_LEVEL_KEYS: Record<string, SignupKey> = {
  "0-2 years": "experience0to2",
  "3-5 years": "experience3to5",
  "6-10 years": "experience6to10",
  "11-15 years": "experience11to15",
  "16-20 years": "experience16to20",
  "20+ years": "experience20plus",
};

/**
 * A `t` scoped to the `Signup` namespace: `useTranslations("Signup")` in the
 * wizard's steps.
 */
export type SignupOptionTranslator = (key: SignupKey) => string;

/**
 * One of the lists above as dropdown options, named in the reader's language.
 */
function localizedOptions(
  keys: Record<string, SignupKey>,
  t: SignupOptionTranslator,
): { value: string; label: string }[] {
  return Object.entries(keys).map(([value, key]) => ({ value, label: t(key) }));
}

/** The industries a profile can state, named in the reader's language. */
export const localizedIndustryOptions = (t: SignupOptionTranslator) =>
  localizedOptions(INDUSTRY_OPTION_KEYS, t);

/** The spans of experience a profile can state, in the reader's language. */
export const localizedExperienceLevels = (t: SignupOptionTranslator) =>
  localizedOptions(EXPERIENCE_LEVEL_KEYS, t);
