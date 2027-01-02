/**
 * Tests for the shared job-field vocabulary helpers, over the English
 * catalogue the site ships.
 */
import { createTranslator } from "next-intl";
import en from "@/messages/en";
import {
  localizedFieldLabel,
  toOptions,
  WORK_ARRANGEMENTS,
  MIN_QUALIFICATIONS,
  SECURITY_CLEARANCES,
  LANGUAGES,
  BENEFITS,
  PAYMENT_TYPES,
  CURRENCIES,
  SCREENING_QUESTION_TYPES,
  type JobFieldTranslator,
} from "@/lib/job-fields";

const t: JobFieldTranslator = createTranslator({
  locale: "en",
  messages: en,
  namespace: "JobFields",
  onError: (error) => {
    throw error;
  },
});

describe("localizedFieldLabel in English", () => {
  it("returns the catalogue name for a known value", () => {
    expect(localizedFieldLabel(t, "jobType", "full-time")).toBe("Full-time");
  });

  it("returns null for empty, null or undefined", () => {
    expect(localizedFieldLabel(t, "jobType", "")).toBeNull();
    expect(localizedFieldLabel(t, "jobType", undefined)).toBeNull();
    expect(localizedFieldLabel(t, "jobType", null)).toBeNull();
  });

  it("de-slugs an unmapped value rather than dropping it", () => {
    expect(localizedFieldLabel(t, "jobType", "some-legacy-value")).toBe(
      "Some legacy value",
    );
  });
});

describe("toOptions", () => {
  it("pairs each vocabulary value with its label", () => {
    expect(
      toOptions(WORK_ARRANGEMENTS, en.JobFields.workArrangement),
    ).toEqual([
      { value: "onsite", label: "On-site" },
      { value: "remote", label: "Remote" },
      { value: "hybrid", label: "Hybrid" },
    ]);
  });
});

// A missing name renders as a raw key in the UI, so assert every Phase-1
// vocabulary is fully named, and that toOptions produces one non-empty option
// per value.
describe("Phase-1 job-builder vocabularies", () => {
  const vocabularies: {
    name: string;
    values: readonly string[];
    labels: Record<string, string>;
  }[] = [
    { name: "min_qualification", values: MIN_QUALIFICATIONS, labels: en.JobFields.minQualification },
    { name: "security_clearance", values: SECURITY_CLEARANCES, labels: en.JobFields.securityClearance },
    { name: "languages", values: LANGUAGES, labels: en.JobFields.language },
    { name: "benefits", values: BENEFITS, labels: en.JobFields.benefit },
    { name: "payment_type", values: PAYMENT_TYPES, labels: en.App.postings.options.paymentType },
    { name: "currency", values: CURRENCIES, labels: en.App.postings.options.currency },
    {
      name: "screening_question_type",
      values: SCREENING_QUESTION_TYPES,
      labels: en.App.postings.hiring.types,
    },
  ];

  it.each(vocabularies)(
    "$name has a non-empty label for every value",
    ({ values, labels }) => {
      expect(Object.keys(labels).sort()).toEqual([...values].sort());
      for (const value of values) {
        expect(labels[value].trim().length).toBeGreaterThan(0);
      }
    },
  );

  it.each(vocabularies)(
    "$name produces one option per value via toOptions",
    ({ values, labels }) => {
      const options = toOptions(values, labels);
      expect(options).toHaveLength(values.length);
      expect(options.every((o) => o.value && o.label)).toBe(true);
    },
  );
});
