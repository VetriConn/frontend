/**
 * Countries and their first-level regions.
 *
 * Deliberately not a full ISO dataset. Vetriconn is a Canadian job board, so
 * Canada and the United States are enumerated properly and everything else
 * falls back to a free-text region, which is the honest behaviour anyway,
 * since "province or state" does not mean the same thing everywhere.
 *
 * Codes are data, names are copy. The code is what the API stores and
 * validates, so it never changes; the name is a word on a page, so on the
 * bilingual surfaces it comes from the message catalogue. The `name` field
 * below is the English one, kept for the English-only console and dashboard,
 * which have no translator above them. See localizedRegionName at the foot of
 * this file for the translated path.
 */

import { PROVINCES, type ProvinceCode } from "@/lib/job-fields";
import type { Messages } from "@/messages/en";

interface Region {
  /** The stored value: an ISO 3166-2 subdivision code. */
  code: string;
  name: string;
}

const CANADA = "Canada";
const UNITED_STATES = "United States";


/*
  Not a second list of provinces.

  lib/job-fields.ts holds the one the backend mirrors (platform rule R15), the
  job board posts against and the dashboard filters on, so this file reads it
  rather than declaring the same thirteen codes again. Two copies would have
  been two things to add a province to, and the catalogue below is keyed by
  code: a code that existed in one list and not the other would have a word in
  French and no way to reach it, or the reverse.

  Mapped rather than aliased because job-fields declares PROVINCES `as const`
  and a Region is mutable; the map also keeps regionsFor's callers from
  reaching the frozen literal.
*/
const CANADIAN_REGIONS: Region[] = PROVINCES.map(({ code, name }) => ({
  code,
  name,
}));

const US_REGIONS: Region[] = [
  { code: "AL", name: "Alabama" }, { code: "AK", name: "Alaska" },
  { code: "AZ", name: "Arizona" }, { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" }, { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" }, { code: "DE", name: "Delaware" },
  { code: "DC", name: "District of Columbia" }, { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" }, { code: "HI", name: "Hawaii" },
  { code: "ID", name: "Idaho" }, { code: "IL", name: "Illinois" },
  { code: "IN", name: "Indiana" }, { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" }, { code: "KY", name: "Kentucky" },
  { code: "LA", name: "Louisiana" }, { code: "ME", name: "Maine" },
  { code: "MD", name: "Maryland" }, { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" }, { code: "MN", name: "Minnesota" },
  { code: "MS", name: "Mississippi" }, { code: "MO", name: "Missouri" },
  { code: "MT", name: "Montana" }, { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" }, { code: "NH", name: "New Hampshire" },
  { code: "NJ", name: "New Jersey" }, { code: "NM", name: "New Mexico" },
  { code: "NY", name: "New York" }, { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" }, { code: "OH", name: "Ohio" },
  { code: "OK", name: "Oklahoma" }, { code: "OR", name: "Oregon" },
  { code: "PA", name: "Pennsylvania" }, { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" }, { code: "SD", name: "South Dakota" },
  { code: "TN", name: "Tennessee" }, { code: "TX", name: "Texas" },
  { code: "UT", name: "Utah" }, { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" }, { code: "WA", name: "Washington" },
  { code: "WV", name: "West Virginia" }, { code: "WI", name: "Wisconsin" },
  { code: "WY", name: "Wyoming" },
];

const REGIONS_BY_COUNTRY: Record<string, Region[]> = {
  [CANADA]: CANADIAN_REGIONS,
  [UNITED_STATES]: US_REGIONS,
};

/** Regions for a country, or an empty list where we do not enumerate them. */
export const regionsFor = (country: string | undefined): Region[] =>
  (country && REGIONS_BY_COUNTRY[country]) || [];

/** Whether the region field should be a dropdown rather than free text. */
export const hasRegions = (country: string | undefined): boolean =>
  regionsFor(country).length > 0;

/** What to call the region in this country. */
/**
 * Which of the three region labels a country takes.
 *
 * A catalogue key rather than a word, so the translated surfaces (the sign-up
 * wizard) and the English-only ones (regionLabelFor below, used by the
 * dashboard's shared form kit) cannot disagree about which country gets
 * which label. Change the branching here and both follow.
 */
export type RegionLabelKey =
  | "regionState"
  | "regionProvince"
  | "regionProvinceOrState";

export const regionLabelKeyFor = (
  country: string | undefined,
): RegionLabelKey => {
  if (country === UNITED_STATES) return "regionState";
  if (country === CANADA) return "regionProvince";
  return "regionProvinceOrState";
};

/** The English label. Used where there is no translator in scope. */
export const regionLabelFor = (country: string | undefined): string => {
  const ENGLISH: Record<RegionLabelKey, string> = {
    regionState: "State",
    regionProvince: "Province",
    regionProvinceOrState: "Province or state",
  };
  return ENGLISH[regionLabelKeyFor(country)];
};

/** Display name for a stored code, falling back to the raw value. */
export const regionName = (
  country: string | undefined,
  code: string | undefined,
): string => {
  if (!code) return "";
  return regionsFor(country).find((r) => r.code === code)?.name ?? code;
};


// ─── The translated names ────────────────────────────────────────────────────

/**
 * A key in the `Provinces` namespace, which is a province code.
 *
 * The namespace is keyed by the codes themselves, so this is the compile-time
 * tie between the vocabulary and the copy: `t(code)` below hands a
 * ProvinceCode to a function that accepts a ProvincesKey, and a province that
 * nobody wrote a French name for fails `tsc --noEmit` here, once, rather than
 * rendering MISSING_MESSAGE on three public pages.
 */
type ProvincesKey = Extract<keyof Messages["Provinces"], string>;

/**
 * A `t` scoped to the `Provinces` namespace.
 *
 * `useTranslations("Provinces")` in a client component and
 * `await getTranslations("Provinces")` in a server one return functions of the
 * same shape, so both satisfy this type and neither helper below has to know
 * which kind of component called it. That is the whole arrangement: the
 * mapping from a code to a word lives here once, and a component supplies
 * nothing but its own translator.
 */
export type ProvinceTranslator = (code: ProvincesKey) => string;

const PROVINCE_CODES: ReadonlySet<string> = new Set(
  PROVINCES.map((province) => province.code),
);

/** Whether a stored value is one of the thirteen Canadian codes. */
export const isProvinceCode = (value: string): value is ProvinceCode =>
  PROVINCE_CODES.has(value);

/**
 * A stored code as the reader's language says it.
 *
 * The bilingual twin of regionName above, and the only function that decides
 * what a region is called on a public page.
 *
 * Canadian codes come from the catalogue. Everything else falls back to
 * regionName, which covers the two other shapes this field takes: a US state,
 * enumerated but English-only (platform gap G19), and the free text a profile
 * outside Canada and the US holds, where there is no code to look up and the
 * stored string is already what the member typed. One call handles all three,
 * so a surface cannot be written for one shape and break on another.
 *
 * Gated on the country rather than on the code alone. No Canadian code is also
 * a US one today, but that is an accident of the two lists and not a rule, and
 * a lookup that leans on it would turn into a wrong province name rather than
 * a type error the day it stopped being true.
 */
export function localizedRegionName(
  t: ProvinceTranslator,
  country: string | undefined,
  code: string | undefined,
): string {
  if (!code) return "";
  if (country === CANADA && isProvinceCode(code)) return t(code);
  return regionName(country, code);
}

/**
 * A country's regions as dropdown options, in the reader's own alphabet.
 *
 * Sorted on the label and not once at module scope, because the order depends
 * on the language: Colombie-Britannique, Nouveau-Brunswick, Nouvelle-Écosse,
 * Québec and Terre-Neuve-et-Labrador all sit somewhere else in French than
 * their English names do, and Île-du-Prince-Édouard moves from P to I. The
 * English order changes too, for a duller reason: the list in job-fields.ts is
 * in code order, which puts Nova Scotia (NS) ahead of Northwest Territories
 * (NT), so sorting by name is a fix on both pages rather than only the French
 * one.
 *
 * The locale is passed rather than left to the runtime default, which is the
 * server's and not the reader's. It does not reorder today's thirteen names,
 * since each pair of them differs before the first accent does; it is here
 * because a collator reading French words should be the French one, and
 * because the same code runs on the server and in the browser and should not
 * depend on which.
 *
 * Mapped before it is sorted: regionsFor hands back the module's own array,
 * and sorting that in place would reorder it for every later caller, the
 * English-only ones included.
 */
export function localizedRegionOptions(
  country: string | undefined,
  t: ProvinceTranslator,
  locale: string,
): { value: string; label: string }[] {
  return regionsFor(country)
    .map((region) => ({
      value: region.code,
      label: localizedRegionName(t, country, region.code),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
}
