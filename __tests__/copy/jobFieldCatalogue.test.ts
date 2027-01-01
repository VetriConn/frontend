/**
 * The job vocabularies and the names the catalogues hold for them.
 *
 * The codes live in lib/job-fields.ts and the names in the JobFields
 * namespace of messages/en.ts and messages/fr.ts, keyed by the codes
 * themselves (platform rule R34). Two things already hold that together at
 * build time: localizedFieldLabel fails `tsc --noEmit` when a code has no
 * English name, and messages/fr.ts is typed from en.ts, so French cannot
 * miss a key English has. __tests__/copy/messageCatalogues.test.ts then
 * catches a French name left as the English one.
 *
 * These tests cover what none of those can see:
 *
 *  - A key in a section that is not a code. It type-checks, nothing reads
 *    it, and it is usually a code that was renamed in the vocabulary and
 *    left behind in the copy.
 *  - The English name on a public page drifting from the one the dashboard
 *    and the admin console read out of the *_LABELS tables. Those surfaces
 *    are English by decision and have their own copy of the words, so the
 *    same job would be called two things depending on where it was read.
 *  - A code with a dot in it. next-intl reads a dot as a path separator, so
 *    such a code could never be a key and would have no name at all.
 *  - The French a Canadian job seeker expects. The catalogue test only
 *    knows that a value differs from English, not that it is the right word.
 */
import en from "@/messages/en";
import fr from "@/messages/fr";
import {
  BENEFITS,
  BENEFIT_LABELS,
  EXPERIENCE_LEVELS,
  EXPERIENCE_LEVEL_LABELS,
  INDUSTRIES,
  INDUSTRY_LABELS,
  JOB_TYPES,
  JOB_TYPE_LABELS,
  LANGUAGES,
  LANGUAGE_LABELS,
  MIN_QUALIFICATIONS,
  MIN_QUALIFICATION_LABELS,
  PHYSICAL_DEMANDS,
  PHYSICAL_DEMAND_LABELS,
  SECURITY_CLEARANCES,
  SECURITY_CLEARANCE_LABELS,
  WORK_ARRANGEMENTS,
  WORK_ARRANGEMENT_LABELS,
  WORK_SCHEDULES,
  WORK_SCHEDULE_LABELS,
} from "@/lib/job-fields";

/*
  Listed here by hand rather than read from lib/job-fields.ts, so that a
  vocabulary dropped from the registry there fails the first test below
  instead of silently shrinking every other one.
*/
const VOCABULARIES = [
  { section: "jobType", codes: JOB_TYPES, english: JOB_TYPE_LABELS },
  {
    section: "workArrangement",
    codes: WORK_ARRANGEMENTS,
    english: WORK_ARRANGEMENT_LABELS,
  },
  {
    section: "experienceLevel",
    codes: EXPERIENCE_LEVELS,
    english: EXPERIENCE_LEVEL_LABELS,
  },
  {
    section: "physicalDemands",
    codes: PHYSICAL_DEMANDS,
    english: PHYSICAL_DEMAND_LABELS,
  },
  {
    section: "workSchedule",
    codes: WORK_SCHEDULES,
    english: WORK_SCHEDULE_LABELS,
  },
  {
    section: "securityClearance",
    codes: SECURITY_CLEARANCES,
    english: SECURITY_CLEARANCE_LABELS,
  },
  {
    section: "minQualification",
    codes: MIN_QUALIFICATIONS,
    english: MIN_QUALIFICATION_LABELS,
  },
  { section: "language", codes: LANGUAGES, english: LANGUAGE_LABELS },
  { section: "industry", codes: INDUSTRIES, english: INDUSTRY_LABELS },
  { section: "benefit", codes: BENEFITS, english: BENEFIT_LABELS },
] as const;

/** A section's names, loosened so a test can index it by any string. */
type Names = Record<string, string>;

describe("the JobFields namespace", () => {
  it("has one section for each of the ten vocabularies and no other", () => {
    const expected = VOCABULARIES.map((v) => v.section).sort();
    expect(Object.keys(en.JobFields).sort()).toEqual(expected);
    expect(Object.keys(fr.JobFields).sort()).toEqual(expected);
  });

  it.each(VOCABULARIES)(
    "$section is keyed by exactly the vocabulary's codes, in both languages",
    ({ section, codes }) => {
      const expected = [...codes].sort();
      expect(Object.keys(en.JobFields[section]).sort()).toEqual(expected);
      expect(Object.keys(fr.JobFields[section]).sort()).toEqual(expected);
    },
  );

  it.each(VOCABULARIES)(
    "$section says in English what the dashboard and the console say",
    ({ section, english }) => {
      const names: Names = en.JobFields[section];
      expect(names).toEqual(english);
    },
  );

  it.each(VOCABULARIES)(
    "$section has no code next-intl would read as a path",
    ({ codes }) => {
      expect(codes.filter((code) => code.includes("."))).toEqual([]);
    },
  );
});

describe("the French job vocabulary", () => {
  it("uses the terms Job Bank uses for how and where the work is done", () => {
    expect(fr.JobFields.jobType["full-time"]).toBe("Temps plein");
    expect(fr.JobFields.jobType["part-time"]).toBe("Temps partiel");
    expect(fr.JobFields.workArrangement.onsite).toBe("Sur place");
    expect(fr.JobFields.workArrangement.remote).toBe("Télétravail");
    expect(fr.JobFields.workArrangement.hybrid).toBe("Hybride");
    expect(fr.JobFields.experienceLevel.mid).toBe("Niveau intermédiaire");
  });

  it("is Canadian French and not European", () => {
    // "week-end" and "licence" are what France says for these two.
    expect(fr.JobFields.workSchedule.weekends).toBe("Fin de semaine");
    expect(fr.JobFields.minQualification.bachelor).toBe("Baccalauréat");
    // The federal names for the clearances a veteran is likely to hold.
    expect(fr.JobFields.securityClearance.reliability).toBe(
      "Cote de fiabilité",
    );
    expect(fr.JobFields.securityClearance["top-secret"]).toBe(
      "Très secret (niveau III)",
    );
  });

  it("names the same code differently in each vocabulary that has it", () => {
    // "none" is a code in three vocabularies and means three things. A flat
    // namespace would have had room for only one of them.
    expect(fr.JobFields.physicalDemands.none).toBe("Aucune exigence physique");
    expect(fr.JobFields.securityClearance.none).toBe("Non requise");
    expect(fr.JobFields.minQualification.none).toBe("Aucun diplôme exigé");
  });
});
