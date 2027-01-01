/**
 * The Event record and its vocabularies.
 *
 * Mirrors src/constants/eventFields.ts and src/types/Event.ts in the backend.
 * The lists are repeated rather than imported because the two repositories do
 * not share a package; they are the API's contract, so a value added there
 * has to be added here before the frontend can filter or label it.
 */

export const EVENT_CATEGORIES = [
  "career-fair",
  "networking",
  "workshop",
  "community",
  "commemoration",
  "volunteering",
  "other",
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_FORMATS = ["in_person", "virtual", "hybrid"] as const;
export type EventFormat = (typeof EVENT_FORMATS)[number];

/**
 * draft: admins only. published: on the public list. cancelled: off the list,
 * and its page still answers, so a shared link says cancelled rather than 404.
 */
export const EVENT_STATUSES = ["draft", "published", "cancelled"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

/** Which events a public list request asks for. */
export const EVENT_WHEN = ["upcoming", "past", "all"] as const;
export type EventWhen = (typeof EVENT_WHEN)[number];

/**
 * An event as the API returns it.
 *
 * `created_by` and `updated_by` are deliberately absent: the public routes
 * project them out, and which admin wrote an event is not the reader's
 * business. The admin routes do return them, and nothing in the console shows
 * them, so they stay off this type rather than being declared and ignored.
 *
 * `starts_at` and `ends_at` are ISO 8601 instants carrying an offset.
 * `timezone` is the IANA name the event is meant to be read in, which is not
 * the same thing: see lib/event-datetime.ts.
 */
export interface EventRecord {
  _id: string;
  title: string;
  /** Rich text, sanitized server side to a small formatting allowlist. */
  description: string;
  category: EventCategory;
  format: EventFormat;
  status: EventStatus;
  cancellation_reason?: string;
  starts_at: string;
  ends_at: string;
  timezone: string;
  organizer_name: string;
  venue_name?: string;
  address?: string;
  city?: string;
  /** A province code, as lib/regions.ts spells them. */
  state_province?: string;
  online_url?: string;
  registration_url?: string;
  image_url?: string;
  createdAt?: string;
  updatedAt?: string;
  /**
   * How many times the event has been saved, on the ADMIN routes only: the
   * public ones project it out. An admin's update quotes the value it loaded
   * as `expected_version`, and the API answers 409 if the event has been
   * saved since. See adminUpdateEvent in lib/api/events.ts.
   */
  __v?: number;
}

/** The filters GET /api/v1/events accepts. */
export interface EventListQuery {
  page?: number;
  limit?: number;
  when?: EventWhen;
  /** Events still running at or after this instant. */
  from?: string;
  /** Events starting at or before this instant. */
  to?: string;
  category?: EventCategory;
  format?: EventFormat;
  province?: string;
  city?: string;
}

/**
 * The body POST /api/v1/events takes.
 *
 * `timezone` and `status` have server-side defaults, and the form always sends
 * both, so an admin never has to know what they are.
 */
export interface CreateEventInput {
  title: string;
  description: string;
  category: EventCategory;
  format: EventFormat;
  starts_at: string;
  ends_at: string;
  organizer_name: string;
  timezone: string;
  status: "draft" | "published";
  venue_name?: string;
  address?: string;
  city?: string;
  state_province?: string;
  online_url?: string;
  registration_url?: string;
  image_url?: string;
}

/**
 * The body PATCH /api/v1/events/:id takes: only what changed.
 *
 * null on an optional field CLEARS it. Not "", which fails the schema's
 * min(1), and not omission, which leaves the old value in place. The three
 * states are distinct on the wire and the form has to mean one of them, which
 * is why these are `| null` rather than optional strings.
 */
export interface UpdateEventInput {
  title?: string;
  description?: string;
  category?: EventCategory;
  format?: EventFormat;
  starts_at?: string;
  ends_at?: string;
  organizer_name?: string;
  timezone?: string;
  status?: EventStatus;
  /** Refused by the API unless `status` is "cancelled" in the same request. */
  cancellation_reason?: string;
  venue_name?: string | null;
  address?: string | null;
  city?: string | null;
  state_province?: string | null;
  online_url?: string | null;
  registration_url?: string | null;
  image_url?: string | null;
}

/** The fields a PATCH may clear by sending null. */
export const CLEARABLE_EVENT_FIELDS = [
  "venue_name",
  "address",
  "city",
  "state_province",
  "online_url",
  "registration_url",
  "image_url",
] as const;
export type ClearableEventField = (typeof CLEARABLE_EVENT_FIELDS)[number];
