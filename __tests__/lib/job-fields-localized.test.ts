/**
 * Tests for localizedFieldLabel, the translated path through the job
 * vocabularies.
 *
 * The translators are next-intl's own, built over the catalogues the site
 * ships. That is deliberate: a hand-written lookup would agree with the
 * helper by construction, while the real one proves that a path such as
 * "jobType.full-time" (a hyphen inside a nested key) resolves, and that every
 * name survives ICU formatting with its apostrophes, ampersands and slashes
 * intact.
 */
import { createTranslator } from "next-intl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import {
  localizedFieldLabel,
  BENEFITS,
  EXPERIENCE_LEVELS,
  INDUSTRIES,
  JOB_TYPES,
  LANGUAGES,
  MIN_QUALIFICATIONS,
  PHYSICAL_DEMANDS,
  SECURITY_CLEARANCES,
  WORK_ARRANGEMENTS,
  WORK_SCHEDULES,
  type JobFieldTranslator,
} from "@/lib/job-fields";

/*
  Any missing message throws here instead of being logged and rendered as its
  own key, which is what next-intl does by default and would let a test that
  only checks "is a non-empty string" pass on "JobFields.jobType.full-time".
*/
const onError = (error: Error) => {
  throw error;
};

const tEn: JobFieldTranslator = createTranslator({
  locale: "en",
  messages: en,
  namespace: "JobFields",
  onError,
});
const tFr: JobFieldTranslator = createTranslator({
  locale: "fr",
  messages: fr,
  namespace: "JobFields",
  onError,
});

const VOCABULARIES = [
  { vocabulary: "jobType", codes: JOB_TYPES },
  {
    vocabulary: "workArrangement",
    codes: WORK_ARRANGEMENTS
  },
  {
    vocabulary: "experienceLevel",
    codes: EXPERIENCE_LEVELS
  },
  {
    vocabulary: "physicalDemands",
    codes: PHYSICAL_DEMANDS
  },
  {
    vocabulary: "workSchedule",
    codes: WORK_SCHEDULES
  },
  {
    vocabulary: "securityClearance",
    codes: SECURITY_CLEARANCES
  },
  {
    vocabulary: "minQualification",
    codes: MIN_QUALIFICATIONS
  },
  { vocabulary: "language", codes: LANGUAGES },
  { vocabulary: "industry", codes: INDUSTRIES },
  { vocabulary: "benefit", codes: BENEFITS },
] as const;

describe("localizedFieldLabel", () => {
  it("says a code in French on a French page", () => {
    expect(localizedFieldLabel(tFr, "jobType", "full-time")).toBe(
      "Temps plein",
    );
    expect(localizedFieldLabel(tFr, "workArrangement", "onsite")).toBe(
      "Sur place",
    );
    expect(localizedFieldLabel(tFr, "experienceLevel", "mid")).toBe(
      "Niveau intermédiaire",
    );
    expect(localizedFieldLabel(tFr, "industry", "skilled-trades")).toBe(
      "Métiers spécialisés",
    );
    expect(localizedFieldLabel(tFr, "benefit", "sick-leave")).toBe(
      "Congés de maladie payés",
    );
  });

  it("says the same code in English on an English page", () => {
    expect(localizedFieldLabel(tEn, "jobType", "full-time")).toBe("Full-time");
    expect(localizedFieldLabel(tEn, "workArrangement", "onsite")).toBe(
      "On-site",
    );
    expect(localizedFieldLabel(tEn, "experienceLevel", "mid")).toBe(
      "Mid level",
    );
  });

  it.each(VOCABULARIES)(
    "has a French name for every $vocabulary code, exactly as the catalogue spells it",
    ({ vocabulary, codes }) => {
      const names: Record<string, string> = fr.JobFields[vocabulary];
      for (const code of codes) {
        expect(localizedFieldLabel(tFr, vocabulary, code)).toBe(names[code]);
      }
    },
  );

  it.each(VOCABULARIES)(
    "has an English name for every $vocabulary code, exactly as the catalogue spells it",
    ({ vocabulary, codes }) => {
      const names: Record<string, string> = en.JobFields[vocabulary];
      for (const code of codes) {
        expect(localizedFieldLabel(tEn, vocabulary, code)).toBe(names[code]);
      }
    },
  );

  it("reads a code in the vocabulary it was asked for and no other", () => {
    // "none" is a code in three vocabularies.
    expect(localizedFieldLabel(tFr, "physicalDemands", "none")).toBe(
      "Aucune exigence physique",
    );
    expect(localizedFieldLabel(tFr, "securityClearance", "none")).toBe(
      "Non requise",
    );
    expect(localizedFieldLabel(tFr, "minQualification", "none")).toBe(
      "Aucun diplôme exigé",
    );
    // "onsite" is a work arrangement. Asked for as a job type it is unknown,
    // so it is de-slugged, not borrowed from the section that does have it.
    expect(localizedFieldLabel(tFr, "jobType", "onsite")).toBe("Onsite");
  });

  it("returns null when the listing does not state the field", () => {
    const t = jest.fn<string, Parameters<JobFieldTranslator>>();
    expect(localizedFieldLabel(t, "jobType", undefined)).toBeNull();
    expect(localizedFieldLabel(t, "jobType", null)).toBeNull();
    expect(localizedFieldLabel(t, "jobType", "")).toBeNull();
    expect(t).not.toHaveBeenCalled();
  });

  it("de-slugs a value no vocabulary knows, without asking the catalogue", () => {
    // Asking would render MISSING_MESSAGE, or the raw key, on a public page.
    const t = jest.fn<string, Parameters<JobFieldTranslator>>();
    expect(localizedFieldLabel(t, "jobType", "some-legacy-value")).toBe(
      "Some legacy value",
    );
    expect(localizedFieldLabel(t, "industry", "forklift_operator")).toBe(
      "Forklift operator",
    );
    expect(t).not.toHaveBeenCalled();
  });

  it("does not mistake a property every object has for a code", () => {
    const t = jest.fn<string, Parameters<JobFieldTranslator>>();
    expect(localizedFieldLabel(t, "jobType", "constructor")).toBe(
      "Constructor",
    );
    expect(localizedFieldLabel(t, "language", "toString")).toBe("ToString");
    expect(t).not.toHaveBeenCalled();
  });

  it("degrades an unknown value the same way in both languages", () => {
    for (const t of [tEn, tFr]) {
      expect(
        ["some-legacy-value", "night_shift", "x"].map((value) =>
          localizedFieldLabel(t, "workSchedule", value),
        ),
      ).toEqual(["Some legacy value", "Night shift", "X"]);
    }
  });
});
