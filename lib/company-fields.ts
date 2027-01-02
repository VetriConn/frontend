/**
 * The company-industry and company-size vocabularies, the ONE list of each.
 *
 * The codes are what the API stores. The names live in
 * messages/{en,fr}/app/companies.ts under App.companies.vocabulary.
 *
 * Deliberately separate from the job taxonomy (lib/job-fields INDUSTRIES):
 * jobs are classified for seekers browsing roles; a company describes its own
 * sector. The two lists share some slugs but are different vocabularies.
 */

export const COMPANY_INDUSTRIES = [
  "technology",
  "healthcare",
  "finance",
  "education",
  "manufacturing",
  "retail",
  "construction",
  "hospitality",
  "media",
  "transportation",
  "energy",
  "agriculture",
  "legal",
  "nonprofit",
  "government",
  "other",
] as const;

export const COMPANY_SIZES = [
  "1-10",
  "11-50",
  "50-200",
  "201-500",
  "501-1000",
  "1001-5000",
  "5001+",
] as const;

export type CompanyIndustry = (typeof COMPANY_INDUSTRIES)[number];
export type CompanySize = (typeof COMPANY_SIZES)[number];

/** The translator for the `App.companies.vocabulary` namespace. */
export type CompanyVocabularyTranslator = (
  key: `industry.${CompanyIndustry}` | `size.${CompanySize}`,
) => string;

const isIndustry = (value: string): value is CompanyIndustry =>
  (COMPANY_INDUSTRIES as readonly string[]).includes(value);

/** Unknown values (legacy free-text entries) de-slug rather than render raw. */
function industryName(
  value: string,
  name: (code: CompanyIndustry) => string,
): string {
  if (isIndustry(value)) return name(value);
  const cleaned = value.replace(/[-_]/g, " ").trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function localizedCompanyIndustryLabel(
  t: CompanyVocabularyTranslator,
  value?: string | null,
): string | null {
  if (!value) return null;
  return industryName(value, (code) => t(`industry.${code}`));
}

export const localizedCompanyIndustryOptions = (
  t: CompanyVocabularyTranslator,
) =>
  COMPANY_INDUSTRIES.map((value) => ({
    value,
    label: t(`industry.${value}`),
  }));

export const localizedCompanySizeOptions = (t: CompanyVocabularyTranslator) =>
  COMPANY_SIZES.map((value) => ({ value, label: t(`size.${value}`) }));
