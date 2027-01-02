/**
 * The message catalogues have to agree with each other.
 *
 * messages/fr.ts is typed as `Messages`, so a key missing from French
 * already fails `tsc --noEmit`. These tests cover the failures the type
 * cannot see:
 *
 *  - A French value left as the English string, which type-checks perfectly
 *    and ships a half-translated page.
 *  - An empty or whitespace value, the other way a key gets "filled in"
 *    without being translated.
 *  - ICU placeholders and rich-text tags that were dropped or renamed in
 *    translation. A missing {count} renders as nothing; a renamed tag throws
 *    at render time, in production, on the page that uses it.
 *  - Em and en dashes. __tests__/copy/noDashes.test.ts walks .ts files and
 *    so already covers these two, but it strips comments and scans source
 *    text; this checks the parsed values, which is the thing a reader sees.
 */
import en from "@/messages/en";
import fr from "@/messages/fr";

type Catalogue = Record<string, unknown>;

/** Every leaf as "Namespace.key", so a failure names the exact string. */
function flatten(value: unknown, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof value === "string") {
    out.set(prefix, value);
    return out;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value as Catalogue)) {
      const path = prefix ? `${prefix}.${key}` : key;
      for (const [k, v] of flatten(child, path)) out.set(k, v);
    }
  }
  return out;
}

const EN = flatten(en);
const FR = flatten(fr);

/** ICU placeholders: {name} and the opening of {name, plural, ...}. */
function placeholders(message: string): Set<string> {
  const found = new Set<string>();
  for (const match of message.matchAll(/\{\s*([A-Za-z0-9_]+)\s*[,}]/g)) {
    found.add(match[1]);
  }
  return found;
}

/** Rich-text tags: <tag> ... </tag> as next-intl's t.rich() reads them. */
function tags(message: string): Set<string> {
  const found = new Set<string>();
  for (const match of message.matchAll(/<\s*([A-Za-z0-9_]+)\s*>/g)) {
    found.add(match[1]);
  }
  return found;
}

/**
 * Strings that are the same in both languages on purpose.
 *
 * Kept deliberately short, and each one justified. Anything not listed here
 * that is identical in French is a key somebody forgot to translate.
 */
const SHARED_BY_DESIGN = new Set<string>([
  // The same words in French.
  "Shared.breadcrumbs.notifications",
  "Shared.pagination.page",
  "Admin.content.eventForm.description",
  "Admin.content.events.columns.actions",
  "Admin.content.meta.notifications",
  "Admin.content.news.columns.actions",
  "Admin.content.news.pill.visible",
  "Admin.content.notifications.title",
  "Admin.content.support.columns.actions",
  "Admin.moderation.community.columns.actions",
  "Admin.moderation.community.status.visible",
  "Admin.moderation.companies.columns.actions",
  "Admin.moderation.companies.stats.total",
  "Admin.moderation.externalJobs.columns.actions",
  "Admin.moderation.jobDetail.fields.certifications",
  "Admin.moderation.jobs.columns.actions",
  "Admin.moderation.jobs.stats.total",
  "Admin.moderation.reports.columns.actions",
  "Admin.people.team.columns.actions",
  "Admin.people.topBar.notifications",
  "Admin.people.users.columns.actions",
  "App.companies.vocabulary.industry.agriculture",
  "App.companies.vocabulary.industry.construction",
  "App.hiring.applicants.columnActions",
  "App.hiring.applicants.columnDate",
  "App.hiring.notifications.title",
  "App.nav.drawerHeading",
  "App.nav.notifications",
  "App.postings.builder.stepNames.description",
  "App.postings.fields.maximum",
  "App.postings.fields.minimum",
  "App.postings.hiring.importance",
  "App.postings.hiring.questionLabel",
  "App.postings.list.columns.actions",
  "App.postings.options.currency.CAD",
  "App.postings.options.currency.USD",
  "App.postings.review.items.type",
  "App.profile.documents.title",
  "App.profile.experienceForm.description",
  "App.profile.imageUpload.original",
  "App.profile.imageUpload.saturation",
  "App.profile.imageUpload.zoom",
  "App.profile.skillNames.Distribution",
  "App.profile.skillNames.Surveillance",
  "App.profile.skillNames.Triage",
  "App.profile.skillNames.Microsoft Office",
  // The greeting borrows these two from French in English too.
  "App.search.greeting.bonjour",
  "App.search.greeting.bonsoir",
  "App.search.finder.popularSearches.administration",
  // Abbreviations and proper nouns that are not translated.
  "Nav.faq", // "FAQ" is the abbreviation in both languages.
  "Home.faqEyebrow",
  "Faq.eyebrow",
  "About.headingBrand", // "Vetriconn".
  "About.benefitsHeadlineHighlight",
  "Jobs.locationFallback", // "Canada".
  "Signup.regionProvince", // "Province" is the same word in both.
  "Events.filterProvince", // The same word again, on the events filter.
  "Events.filterFormat", // "Format" is the same word in both.
  // Six of the thirteen provinces and territories are spelled identically in
  // the Translation Bureau's French forms. The other seven are not, and are
  // deliberately absent from this list so that blanking one is still caught.
  "Provinces.AB", // Alberta.
  "Provinces.MB", // Manitoba.
  "Provinces.NU", // Nunavut.
  "Provinces.ON", // Ontario.
  "Provinces.SK", // Saskatchewan.
  "Provinces.YT", // Yukon.
  // Six of the 77 job-vocabulary names are the same word in French. Two are
  // languages whose French name is spelled as the English one, and four are
  // industries. The other 71 differ and are deliberately absent from this
  // list, so that leaving one in English is still caught.
  "JobFields.language.mandarin", // Mandarin.
  "JobFields.language.tagalog", // Tagalog.
  "JobFields.industry.administration", // Administration.
  "JobFields.industry.agriculture", // Agriculture.
  "JobFields.industry.finance", // Finance.
  "JobFields.industry.construction", // Construction.
  // Two of the twelve skills the application form offers when a posting
  // lists none. One is a product's name. The other is the word Canadian
  // French uses too: the Office québécois de la langue française accepts
  // "leadership" as it stands. The other ten differ and are absent from this
  // list.
  "JobApplyForm.fallbackSkills.microsoftOffice", // Microsoft Office.
  "JobApplyForm.fallbackSkills.leadership", // Leadership.
]);

describe("message catalogues", () => {
  it("has at least one namespace, so a bad import fails loudly", () => {
    expect(EN.size).toBeGreaterThan(100);
  });

  it("French has exactly the same keys as English", () => {
    const missingInFr = [...EN.keys()].filter((k) => !FR.has(k));
    const extraInFr = [...FR.keys()].filter((k) => !EN.has(k));
    expect({ missingInFr, extraInFr }).toEqual({
      missingInFr: [],
      extraInFr: [],
    });
  });

  it("has no empty or whitespace-only values", () => {
    const blank: string[] = [];
    for (const [catalogue, map] of [
      ["en", EN],
      ["fr", FR],
    ] as const) {
      for (const [key, value] of map) {
        if (value.trim() === "") blank.push(`${catalogue}: ${key}`);
      }
    }
    expect(blank).toEqual([]);
  });

  it("has no untranslated French values", () => {
    const identical: string[] = [];
    for (const [key, english] of EN) {
      if (SHARED_BY_DESIGN.has(key)) continue;
      const french = FR.get(key);
      if (french === english) identical.push(key);
    }
    expect(identical).toEqual([]);
  });

  it("keeps every ICU placeholder through translation", () => {
    const broken: string[] = [];
    for (const [key, english] of EN) {
      const french = FR.get(key);
      if (french === undefined) continue;
      const expected = [...placeholders(english)].sort();
      const actual = [...placeholders(french)].sort();
      if (expected.join(",") !== actual.join(",")) {
        broken.push(`${key}: en {${expected}} vs fr {${actual}}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it("keeps every rich-text tag through translation", () => {
    const broken: string[] = [];
    for (const [key, english] of EN) {
      const french = FR.get(key);
      if (french === undefined) continue;
      const expected = [...tags(english)].sort();
      const actual = [...tags(french)].sort();
      if (expected.join(",") !== actual.join(",")) {
        broken.push(`${key}: en <${expected}> vs fr <${actual}>`);
      }
    }
    expect(broken).toEqual([]);
  });

  it("has no em or en dashes in any value", () => {
    const DASH = /[–—]/;
    const offenders: string[] = [];
    for (const [catalogue, map] of [
      ["en", EN],
      ["fr", FR],
    ] as const) {
      for (const [key, value] of map) {
        if (DASH.test(value)) offenders.push(`${catalogue}: ${key}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
