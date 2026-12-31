/**
 * Labels for the event vocabularies, for two kinds of surface.
 *
 * The public pages are bilingual and the admin console is English, so a
 * category has to be sayable twice. Rather than two independent lists, this
 * file maps each code to a catalogue key, and the English words live in the
 * catalogue like all the other copy. The admin side reads the same keys
 * through the same catalogue, in English, so the console and the public page
 * cannot drift apart: there is one word per code, in one place.
 *
 * This is the pattern lib/regions.ts already uses for the province and state
 * labels, and for the same reason.
 */

import type {
  EventCategory,
  EventFormat,
  EventStatus,
  EventWhen,
} from "@/types/event";
import type { Messages } from "@/messages/en";

/**
 * A key in the `Events` namespace.
 *
 * Typed against the catalogue so `t(EVENT_CATEGORY_KEYS[category])` checks
 * like any other t() call: rename a key in messages/en.ts and this file fails
 * `tsc --noEmit` rather than rendering MISSING_MESSAGE to a visitor. The
 * import is `import type`, so it is erased at compile time and the catalogue
 * does not follow this module into a bundle.
 */
type EventsKey = Extract<keyof Messages["Events"], string>;

/** The `Events` catalogue key for each category. */
export const EVENT_CATEGORY_KEYS: Record<EventCategory, EventsKey> = {
  "career-fair": "categoryCareerFair",
  networking: "categoryNetworking",
  workshop: "categoryWorkshop",
  community: "categoryCommunity",
  commemoration: "categoryCommemoration",
  volunteering: "categoryVolunteering",
  other: "categoryOther",
};

/** The `Events` catalogue key for each format. */
export const EVENT_FORMAT_KEYS: Record<EventFormat, EventsKey> = {
  in_person: "formatInPerson",
  virtual: "formatVirtual",
  hybrid: "formatHybrid",
};

/** The `Events` catalogue key for each slice of the calendar. */
export const EVENT_WHEN_KEYS: Record<EventWhen, EventsKey> = {
  upcoming: "whenUpcoming",
  past: "whenPast",
  all: "whenAll",
};

/**
 * A code as the admin console says it: "career-fair" to "Career fair".
 *
 * The console sits outside app/[locale] and has no translator above it, so it
 * cannot read the keys above. Deliberately a de-slugging and not a second
 * table of English words: a table would be the same seven categories spelled
 * out twice, in two files, with nothing holding them together, and the first
 * time somebody reworded one the console and the public page would disagree.
 * This is the same fallback lib/job-fields.ts's `fieldLabel` applies to a
 * value it has no label for, and it reads correctly for every code in all
 * three event vocabularies.
 *
 * When the console is translated (platform G18) these call sites become t()
 * calls against the keys above, which is what the keys are for.
 */
export const adminEventLabel = (code: string): string =>
  code.replace(/[-_]/g, " ").replace(/^./, (character) => character.toUpperCase());

/** The pill colour each status gets in the console's table. */
export const EVENT_STATUS_TONES: Record<
  EventStatus,
  "gray" | "emerald" | "rose"
> = {
  draft: "gray",
  published: "emerald",
  cancelled: "rose",
};

/**
 * The time zones the form offers.
 *
 * The six Canadian zones, because that is where the events are. The field
 * accepts any IANA name the runtime knows, so this list bounds the dropdown
 * and not the data: an event somewhere else would need a seventh entry here,
 * not a schema change.
 */
export const EVENT_TIME_ZONES: readonly { value: string; label: string }[] = [
  { value: "America/St_Johns", label: "Newfoundland (St. John's)" },
  { value: "America/Halifax", label: "Atlantic (Halifax)" },
  { value: "America/Toronto", label: "Eastern (Toronto)" },
  { value: "America/Winnipeg", label: "Central (Winnipeg)" },
  { value: "America/Regina", label: "Central, no daylight saving (Regina)" },
  { value: "America/Edmonton", label: "Mountain (Edmonton)" },
  { value: "America/Vancouver", label: "Pacific (Vancouver)" },
];

/** What the API falls back to when an event is created without a zone. */
export const DEFAULT_EVENT_TIME_ZONE = "America/Toronto";

/**
 * The three rules the API enforces across fields, checked here as well.
 *
 * The server is still the authority: it runs eventConsistencyErrors on the
 * merged event, and a PATCH that breaks one of these comes back a 400
 * whatever the form thought. Mirroring them is about the admin not having to
 * round-trip to find out that a virtual event needs a link, and about the
 * Save button being honest before it is pressed.
 *
 * Returns the field names in trouble, so the form can mark them, rather than
 * sentences, which would have to be translated twice for a console that is
 * English today and will not be forever.
 */
export interface EventConsistencyShape {
  format: EventFormat;
  /** ISO instants, or empty while the form is half-filled. */
  starts_at: string;
  ends_at: string;
  city?: string;
  online_url?: string;
  registration_url?: string;
}

export type EventConsistencyProblem = "ends_at" | "city" | "online_url";

export function eventConsistencyProblems(
  event: EventConsistencyShape,
): EventConsistencyProblem[] {
  const problems: EventConsistencyProblem[] = [];

  const start = Date.parse(event.starts_at);
  const end = Date.parse(event.ends_at);
  // Only once both ends parse. A half-typed start is the form's own
  // "required" problem, not a consistency one, and reporting both at once
  // tells the admin their end time is wrong when it is the start that is
  // missing.
  if (!Number.isNaN(start) && !Number.isNaN(end) && end <= start) {
    problems.push("ends_at");
  }
  if (event.format !== "virtual" && !event.city?.trim()) {
    problems.push("city");
  }
  if (
    event.format === "virtual" &&
    !event.online_url?.trim() &&
    !event.registration_url?.trim()
  ) {
    problems.push("online_url");
  }
  return problems;
}

// ─── The admin form's own checks ─────────────────────────────────────────────

/** The fields of the event form that can be in trouble, in screen order. */
export const EVENT_FORM_FIELDS = [
  "title",
  "organizer_name",
  "description",
  "starts_at",
  "ends_at",
  "city",
  "online_url",
  "registration_url",
  "image_url",
] as const;
export type EventFormField = (typeof EVENT_FORM_FIELDS)[number];

/**
 * What is wrong with a field, as a code.
 *
 * Codes and not sentences, for the reason eventConsistencyProblems gives: the
 * console is English today and will not be forever, and a sentence written
 * here would have to be found and translated a second time.
 */
export type EventFormProblem =
  | "required"
  | "end_before_start"
  | "needs_city"
  | "needs_link"
  | "not_a_link";

export interface EventFormValues {
  title: string;
  /** Rich text, as the editor holds it. */
  description: string;
  organizer_name: string;
  format: EventFormat;
  /** Resolved instants, or null while a time is missing or half-typed. */
  starts_at: string | null;
  ends_at: string | null;
  city: string;
  online_url: string;
  registration_url: string;
  image_url: string;
}

/**
 * The words in a piece of rich text, with the markup taken out.
 *
 * An editor that has been typed in and cleared still holds a tag or two
 * ("<br>", "<p></p>"), so "is the string empty" is the wrong question for a
 * required rich-text field. This is the right one.
 */
export function richTextWords(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A dotted domain name, as the API's own URL check spells one. */
const DOMAIN_NAME = /^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

/**
 * Whether the API would take this as a link.
 *
 * It mirrors the backend's z.httpUrl(): an address that parses, on http or
 * https, at a dotted domain name. A looser test, "starts with https://", let
 * through "https://" on its own, which is what an admin is left with after
 * clearing a pasted link down to the placeholder, and bare hosts such as
 * "https://intranet/page"; the API refused both with a "Validation failed"
 * that marked no field.
 */
export function isHttpLink(value: string): boolean {
  try {
    const { protocol, hostname } = new URL(value);
    return /^https?:$/.test(protocol) && DOMAIN_NAME.test(hostname);
  } catch {
    return false;
  }
}

/**
 * Everything that would make the API refuse this form, by field.
 *
 * The three cross-field rules come from eventConsistencyProblems above, so
 * there is one statement of them. Added to those are the plainly required
 * fields and the shape of the three links, which the API validates as http or
 * https addresses and answers with a bare "Validation failed" when one is
 * not. The server is still the authority on all of it.
 *
 * One problem per field. Where two could apply the one named is the one the
 * admin has to fix first: an end time that is missing is "required", and only
 * once it is there can it be "end_before_start".
 */
export function eventFormProblems(
  values: EventFormValues,
): Partial<Record<EventFormField, EventFormProblem>> {
  const problems: Partial<Record<EventFormField, EventFormProblem>> = {};

  if (!values.title.trim()) problems.title = "required";
  if (!values.organizer_name.trim()) problems.organizer_name = "required";
  if (!richTextWords(values.description)) problems.description = "required";
  if (!values.starts_at) problems.starts_at = "required";
  if (!values.ends_at) problems.ends_at = "required";

  const consistency = eventConsistencyProblems({
    format: values.format,
    starts_at: values.starts_at ?? "",
    ends_at: values.ends_at ?? "",
    city: values.city,
    online_url: values.online_url,
    registration_url: values.registration_url,
  });
  if (consistency.includes("ends_at")) problems.ends_at = "end_before_start";
  if (consistency.includes("city")) problems.city = "needs_city";
  if (consistency.includes("online_url")) problems.online_url = "needs_link";

  for (const field of ["online_url", "registration_url", "image_url"] as const) {
    const value = values[field].trim();
    if (value && !isHttpLink(value)) problems[field] = "not_a_link";
  }

  return problems;
}
