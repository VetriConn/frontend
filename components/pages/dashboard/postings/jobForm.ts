/**
 * The job builder's data layer: step definitions, the form's shape and blank
 * state, the dropdown option lists derived from the shared vocabularies, and
 * the payload-cleaning helpers. Split from CreateJobPosting.tsx (#47), which
 * carried all of this plus the form kit, six steps and the orchestrator in
 * one 2,100-line file.
 */
import {
  INDUSTRIES,
  JOB_TYPES,
  WORK_ARRANGEMENTS,
  EXPERIENCE_LEVELS,
  PHYSICAL_DEMANDS,
  WORK_SCHEDULES,
  PAYMENT_TYPES,
  MIN_QUALIFICATIONS,
  SECURITY_CLEARANCES,
  LANGUAGES,
  BENEFITS,
  CURRENCIES,
  localizedFieldLabel,
  type JobFieldTranslator,
  type JobVocabulary,
  type ScreeningQuestion,
  type JobFaq,
} from "@/lib/job-fields";
import type { Compensation } from "@/types/job";
import type { ApiFieldError } from "@/lib/api/client";
import type en from "@/messages/en/app/postings";

// ─── Constants ───────────────────────────────────────────────────────────────

/** A step's name, as its key under App.postings.builder.stepNames. */
export type StepKey = keyof typeof en.builder.stepNames;

export const WIZARD_STEPS: readonly { number: number; key: StepKey }[] = [
  { number: 1, key: "jobDetails" },
  { number: 2, key: "description" },
  { number: 3, key: "requirements" },
  { number: 4, key: "salaryLocation" },
  { number: 5, key: "screeningHiring" },
  { number: 6, key: "review" },
];

// The lite "quick post" path: one Essentials step, then Preview. Aimed at an
// individual posting a single job; companies use the full builder for the
// richer data that powers matching.
export const LITE_STEPS: readonly { number: number; key: StepKey }[] = [
  { number: 1, key: "essentials" },
  { number: 2, key: "preview" },
];

type Options = typeof en.options;

/** A `t` scoped to App.postings.options. */
export type JobOptionTranslator = (
  key:
    | `paymentType.${keyof Options["paymentType"]}`
    | `currency.${keyof Options["currency"]}`,
) => string;

/**
 * Dropdown options, derived from the shared vocabularies in lib/job-fields:
 * the same values the backend validates, the scraper's classifier emits and
 * the browse filters query. This form used to declare its own lists, which
 * offered a tech-startup category set no filter could match, called
 * remote/onsite/hybrid an "employment type", and mixed schedule values into
 * the physical-demands select.
 */
export function jobOptions(t: JobFieldTranslator, tOptions: JobOptionTranslator) {
  const named = <V extends string>(
    vocabulary: JobVocabulary,
    values: readonly V[],
  ) =>
    values.map((value) => ({
      value,
      label: localizedFieldLabel(t, vocabulary, value) ?? value,
    }));
  return {
    categories: named("industry", INDUSTRIES),
    jobTypes: named("jobType", JOB_TYPES),
    workArrangements: named("workArrangement", WORK_ARRANGEMENTS),
    experienceLevels: named("experienceLevel", EXPERIENCE_LEVELS),
    physicalDemands: named("physicalDemands", PHYSICAL_DEMANDS),
    workSchedules: named("workSchedule", WORK_SCHEDULES),
    minQualifications: named("minQualification", MIN_QUALIFICATIONS),
    securityClearances: named("securityClearance", SECURITY_CLEARANCES),
    languages: named("language", LANGUAGES),
    benefits: named("benefit", BENEFITS),
    paymentTypes: PAYMENT_TYPES.map((value) => ({
      value,
      label: tOptions(`paymentType.${value}`),
    })),
    currencies: CURRENCIES.map((value) => ({
      value,
      label: tOptions(`currency.${value}`),
    })),
  };
}

/** The value a select hands back is only trusted after this membership check. */
export function asVocab<V extends string>(
  values: readonly V[],
  value: string,
): V | "" {
  return (values as readonly string[]).includes(value) ? (value as V) : "";
}

export interface JobFormData {
  // Step 1 — Job Details
  job_title: string;
  job_category: string;
  job_type: string;
  work_arrangement: string;

  // Step 2 — Description
  description: string;
  responsibilities: string; // one item per line
  requirements: string; // one item per line → qualifications[]

  // Step 3 — Requirements & Experience
  experience_level: string;
  skills: string;
  physical_demands: string;

  // Step 4 — Salary & Location
  salary_min: string;
  salary_max: string;
  payment_type: string;
  currency: string;
  city: string;
  state_province: string;
  country: string;
  work_schedule: string;

  // Phase-1 job-builder fields
  min_qualification: string;
  security_clearance: string;
  requires_drivers_license: boolean;
  visa_sponsorship: boolean;
  veteran_friendly: boolean;
  accommodations_offered: boolean;
  physically_accessible: boolean;
  open_to_returners: boolean;
  languages: string[];
  benefits: string[];
  certifications: string; // comma-separated free text
  openings: string;
  application_deadline: string;
  start_date: string;

  // Phase-2 job-builder fields (Step 5 — Screening & Hiring)
  screening_questions: ScreeningQuestion[];
  faqs: JobFaq[];
  hiring_stages: string[];
}

export interface FormErrors {
  [key: string]: string;
}

export const INITIAL_FORM_DATA: JobFormData = {
  job_title: "",
  job_category: "",
  job_type: "",
  work_arrangement: "",
  description: "",
  responsibilities: "",
  requirements: "",
  experience_level: "",
  skills: "",
  physical_demands: "",
  salary_min: "",
  salary_max: "",
  payment_type: "",
  currency: "CAD",
  city: "",
  state_province: "",
  country: "Canada",
  work_schedule: "",
  min_qualification: "",
  security_clearance: "",
  requires_drivers_license: false,
  visa_sponsorship: false,
  veteran_friendly: false,
  accommodations_offered: false,
  physically_accessible: false,
  open_to_returners: false,
  languages: [],
  benefits: [],
  certifications: "",
  openings: "",
  application_deadline: "",
  start_date: "",
  screening_questions: [],
  faqs: [],
  hiring_stages: [],
};

// ─── Pay ─────────────────────────────────────────────────────────────────────

type PayFormFields = Pick<
  JobFormData,
  "salary_min" | "salary_max" | "payment_type" | "currency"
>;

/** True when the form describes an unpaid volunteer role. */
export function isVolunteerForm(
  formData: Pick<JobFormData, "payment_type">,
): boolean {
  return formData.payment_type === "volunteer";
}

/**
 * The form, with the one rule pay has: a volunteer role states no salary.
 *
 * The server refuses "volunteer" together with a figure, and the board would
 * otherwise print a pay range beside "Volunteer, unpaid". Every way a value
 * enters the form goes through here (an edit, and a posting loaded for
 * editing), so there is no state in which the form holds both, and what is
 * submitted, validated and previewed can each read the form as it stands.
 */
export function withVolunteerPayRule(form: JobFormData): JobFormData {
  return isVolunteerForm(form) && (form.salary_min || form.salary_max)
    ? { ...form, salary_min: "", salary_max: "" }
    : form;
}

/**
 * Whether the form still owes a salary: neither box filled, on a role that
 * is paid. Step validation and the Review step's checklist both ask this, so
 * they cannot disagree about a volunteer role, which owes none.
 */
export function isSalaryMissing(
  formData: Pick<JobFormData, "salary_min" | "salary_max" | "payment_type">,
): boolean {
  return (
    !isVolunteerForm(formData) && !formData.salary_min && !formData.salary_max
  );
}

/** One text or select edit applied to the form, pay rule included. */
export function applyFieldChange(
  form: JobFormData,
  field: keyof JobFormData,
  value: string,
): JobFormData {
  return withVolunteerPayRule({ ...form, [field]: value });
}

/**
 * The pay the form describes, in the shape the display helpers read.
 *
 * The Review step formats this with lib/job-display, the same function the
 * board uses, so the preview is the line a candidate will read and not a
 * second opinion about how to print money. An empty or zero box is an
 * unstated figure, exactly as the server stores it.
 */
export function formCompensation(formData: PayFormFields): Compensation {
  const min = Number(formData.salary_min);
  const max = Number(formData.salary_max);
  const basis = asVocab(PAYMENT_TYPES, formData.payment_type);
  return {
    ...(min > 0 ? { min } : {}),
    ...(max > 0 ? { max } : {}),
    currency: formData.currency,
    ...(basis ? { basis } : {}),
  };
}

// ─── Problems ────────────────────────────────────────────────────────────────

/** Which builder is running: the six-step one, or quick post. */
export type BuilderMode = "full" | "lite";

/**
 * The fields the builder can mark in place, each with its message underneath,
 * in the order a reader meets them.
 */
const MARKED_FIELDS = [
  "job_title",
  "job_category",
  "city",
  "payment_type",
  "salary_min",
  "description",
  "responsibilities",
] as const;

export type MarkedField = (typeof MARKED_FIELDS)[number];

/**
 * The step each of those fields is edited on.
 *
 * One table, because two things ask it. Step validation asks which problems
 * belong to the step on screen, and a refusal from the server asks which step
 * to open so that the field it names can be seen: Publish is pressed on the
 * last step, where none of these fields is drawn.
 */
export const FIELD_STEP: Record<BuilderMode, Record<MarkedField, number>> = {
  full: {
    job_title: 1,
    job_category: 1,
    description: 2,
    responsibilities: 2,
    city: 4,
    payment_type: 4,
    salary_min: 4,
  },
  // Quick post edits everything on its one Essentials step.
  lite: {
    job_title: 1,
    job_category: 1,
    city: 1,
    payment_type: 1,
    salary_min: 1,
    description: 1,
    responsibilities: 1,
  },
};

export type ProblemKey = keyof typeof en.problems;

/** A `t` scoped to App.postings.problems. */
export type ProblemTranslator = (key: ProblemKey) => string;

/** What is wrong with one marked field as the form stands, or nothing. */
function fieldProblem(
  field: MarkedField,
  formData: JobFormData,
): ProblemKey | undefined {
  switch (field) {
    case "job_title":
      return formData.job_title.trim() ? undefined : "titleRequired";
    case "job_category":
      return formData.job_category ? undefined : "categoryRequired";
    case "city":
      return formData.city.trim() ? undefined : "cityRequired";
    case "payment_type":
      // A figure with no type is read as an annual salary wherever it is
      // printed. Every posting owes one: a paid role states a salary, and an
      // unpaid one says so here.
      return formData.payment_type ? undefined : "paymentTypeRequired";
    case "salary_min":
      // Both checks pass a volunteer role by. It owes no salary, which is
      // what isSalaryMissing knows, and it holds none to put in order: the
      // form empties the boxes when that payment type is chosen.
      if (isSalaryMissing(formData)) {
        return "salaryRequired";
      }
      return formData.salary_min &&
        formData.salary_max &&
        Number(formData.salary_min) > Number(formData.salary_max)
        ? "salaryOrder"
        : undefined;
    case "description":
      // The brief is HTML, so an empty editor can still hold "<br>"; require
      // real text, not just tags.
      return formData.description.replace(/<[^>]*>/g, "").trim()
        ? undefined
        : "briefRequired";
    case "responsibilities":
      return formData.responsibilities.trim()
        ? undefined
        : "responsibilityRequired";
  }
}

/**
 * What one step still needs before the builder moves on. A step that edits
 * none of the marked fields (Requirements, Screening, Review) needs nothing.
 */
export function stepProblems(
  mode: BuilderMode,
  step: number,
  formData: JobFormData,
  t: ProblemTranslator,
): FormErrors {
  const problems: FormErrors = {};
  for (const field of MARKED_FIELDS) {
    if (FIELD_STEP[mode][field] !== step) continue;
    const problem = fieldProblem(field, formData);
    if (problem) problems[field] = t(problem);
  }
  return problems;
}

/**
 * The form field a refused request field is edited through, where the two
 * are named differently. The title is "role" on the wire. Both salary figures
 * share the one message slot under the salary row.
 */
const REQUEST_FIELD: Record<string, MarkedField> = {
  role: "job_title",
  salary_max: "salary_min",
};

const isMarkedField = (field: string): field is MarkedField =>
  (MARKED_FIELDS as readonly string[]).includes(field);

/**
 * The server's refusal, laid over the form: one message per marked field,
 * the first the server gave for it.
 *
 * `field` is a path into the request ("responsibilities.3"), so the head of
 * the path is what names the form field. A refusal about anything the
 * builder cannot mark in place is left out, and the caller reports that one
 * in words.
 */
export function serverFieldProblems(
  fieldErrors: readonly ApiFieldError[],
): Partial<Record<MarkedField, string>> {
  const problems: Partial<Record<MarkedField, string>> = {};
  for (const { field, message } of fieldErrors) {
    const head = field.split(".")[0];
    const target = REQUEST_FIELD[head] ?? head;
    if (isMarkedField(target) && !problems[target]) problems[target] = message;
  }
  return problems;
}

// ─── Phase-2 payload cleaners ────────────────────────────────────────────────
// The editors keep half-filled rows while you type; these strip them out at
// submit time so a blank row never reaches the server or a live listing.

export function cleanScreeningQuestions(
  questions: ScreeningQuestion[],
): ScreeningQuestion[] | undefined {
  const cleaned = questions
    .filter((q) => q.question.trim())
    .map((q) => {
      const isChoice = q.type === "single_choice" || q.type === "multi_choice";
      const options = isChoice
        ? (q.options ?? []).map((o) => o.trim()).filter(Boolean)
        : undefined;
      const valid =
        q.type === "yes_no"
          ? ["yes", "no"]
          : isChoice
            ? (options ?? [])
            : [];
      const preferred = (q.preferred_answers ?? []).filter((a) =>
        valid.includes(a),
      );
      return {
        id: q.id,
        question: q.question.trim(),
        type: q.type,
        ...(options ? { options } : {}),
        ...(preferred.length ? { preferred_answers: preferred } : {}),
        ...(q.type !== "short_text" ? { weight: q.weight ?? 3 } : {}),
        ...(q.required ? { required: true } : {}),
        ...(q.knockout && preferred.length ? { knockout: true } : {}),
      } satisfies ScreeningQuestion;
    });
  return cleaned.length ? cleaned : undefined;
}

export function cleanFaqs(faqs: JobFaq[]): JobFaq[] | undefined {
  const cleaned = faqs
    .filter((f) => f.question.trim() && f.answer.trim())
    .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }));
  return cleaned.length ? cleaned : undefined;
}

export function cleanStages(stages: string[]): string[] | undefined {
  const cleaned = stages.map((s) => s.trim()).filter(Boolean);
  return cleaned.length ? cleaned : undefined;
}

// Skills are stored as one comma/newline string (the public page splits them
// the same way); the pill input works in arrays, so convert at the boundary.
export function splitSkills(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// A "one item per line" textarea → a clean list; empty → undefined so the
// column is omitted rather than stored as [].
export function linesToList(text: string): string[] | undefined {
  const items = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return items.length ? items : undefined;
}

/**
 * What a list field sends when the posting is saved.
 *
 * The cleaners above return undefined for an empty list, which drops the key
 * from the JSON body, and the server reads an absent key as "leave this
 * column alone". On an edit that made deleting every screening question, FAQ,
 * stage or requirement look saved while the old ones stayed live. An edit
 * sends the empty list, which is the removal; a new posting has nothing to
 * remove and keeps omitting the key.
 */
export function listForUpdate<T>(
  list: T[] | undefined,
  editing: boolean,
): T[] | undefined {
  return editing ? (list ?? []) : list;
}
