/**
 * Profile dropdown vocabularies, deliberately zod-free: importing them from
 * lib/validation dragged the whole zod schema graph into any route that just
 * needed dropdown options (the profile page's chunk shrank measurably).
 * lib/validation re-exports both for compatibility.
 */

import type { Messages } from "@/messages/en";

// Experience levels for dropdown (standardized format matching profile settings)
//
// "0 to 2 years", in words. The labels used to join the two numbers with an
// en dash, written as an escape so the copy test that forbids dashes never
// saw it. The sign-up page reads the same names from the catalogue, which
// cannot hold a dash at all, so the two are spelled the same way here.
export const EXPERIENCE_LEVELS = [
  { value: "0-2 years", label: "0 to 2 years" },
  { value: "3-5 years", label: "3 to 5 years" },
  { value: "6-10 years", label: "6 to 10 years" },
  { value: "11-15 years", label: "11 to 15 years" },
  { value: "16-20 years", label: "16 to 20 years" },
  { value: "20+ years", label: "20+ years" },
];

// Industry options for job seekers (standardized format matching profile settings)
export const INDUSTRY_OPTIONS = [
  { value: "Government & Public Administration", label: "Government & Public Administration" },
  { value: "Defence & Military", label: "Defence & Military" },
  { value: "Healthcare & Medical", label: "Healthcare & Medical" },
  { value: "Information Technology", label: "Information Technology" },
  { value: "Engineering", label: "Engineering" },
  { value: "Logistics & Supply Chain", label: "Logistics & Supply Chain" },
  { value: "Education & Training", label: "Education & Training" },
  { value: "Construction & Trades", label: "Construction & Trades" },
  { value: "Finance & Accounting", label: "Finance & Accounting" },
  { value: "Law Enforcement & Security", label: "Law Enforcement & Security" },
  { value: "Transportation", label: "Transportation" },
  { value: "Telecommunications", label: "Telecommunications" },
  { value: "Manufacturing", label: "Manufacturing" },
  { value: "Non-profit & Community", label: "Non-profit & Community" },
  { value: "Other", label: "Other" },
];

// ─── The translated names ────────────────────────────────────────────────────

/*
  The two lists above are what the dashboard reads, in English, and their
  `value`s are what is stored on a profile: the wire contract, which does not
  change. The sign-up wizard offers the same two lists on a page published in
  both languages, so there the NAME of each value comes from the Signup
  namespace of the message catalogues. This is the pattern lib/event-fields.ts
  uses, and for the same reason: a value such as "Government & Public
  Administration" cannot be a catalogue key itself, so each one is mapped to
  the key its name is filed under.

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
 * One of the lists above with its names in the reader's language.
 *
 * Values and order are untouched: the order is the curated one (the sectors
 * this audience most often comes from first, "Other" last), not an
 * alphabetical one, so it is the same in both languages. A value with no key
 * keeps its English label, so a value added above and forgotten here still
 * renders, and __tests__/lib/profile-options.test.ts fails until it has one.
 */
function localizedOptions(
  options: { value: string; label: string }[],
  keys: Record<string, SignupKey>,
  t: SignupOptionTranslator,
): { value: string; label: string }[] {
  return options.map(({ value, label }) => {
    const key = keys[value];
    return { value, label: key ? t(key) : label };
  });
}

/** The industries a profile can state, named in the reader's language. */
export const localizedIndustryOptions = (t: SignupOptionTranslator) =>
  localizedOptions(INDUSTRY_OPTIONS, INDUSTRY_OPTION_KEYS, t);

/** The spans of experience a profile can state, in the reader's language. */
export const localizedExperienceLevels = (t: SignupOptionTranslator) =>
  localizedOptions(EXPERIENCE_LEVELS, EXPERIENCE_LEVEL_KEYS, t);
