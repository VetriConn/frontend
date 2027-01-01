/**
 * Events API Service
 *
 * The public list and detail routes, and the admin manager's five.
 *
 * Paths are written out inline, as lib/api/jobs.ts does. API_CONFIG.ENDPOINTS
 * covers auth, the user and the contact form and nothing added since, so a new
 * module following it would be adding to a map only a third of the API uses.
 */

import {
  apiFetch,
  API_BASE_URL,
  ApiEnvelope,
  PaginatedApiEnvelope,
} from "./client";
import type {
  CreateEventInput,
  EventListQuery,
  EventRecord,
  EventStatus,
  UpdateEventInput,
} from "@/types/event";

/** The pagination block the backend's paginated() envelope carries. */
export type EventPagination = NonNullable<
  PaginatedApiEnvelope<EventRecord[]>["pagination"]
>;

export interface EventsPage {
  events: EventRecord[];
  /** Absent when the response carried no envelope. */
  pagination?: EventPagination;
}

const PUBLIC_EVENTS = `${API_BASE_URL}/api/v1/events`;

/**
 * GET /api/v1/events: published events, soonest first.
 *
 * `when` defaults to "upcoming" server side, which includes an event that has
 * started and not finished. "past" reverses the sort, latest first.
 *
 * Every filter is appended only when it has a value: an empty string reaches
 * the schema as a value and fails its min(1), so "no city filter" has to be
 * an absent parameter rather than an empty one.
 */
export async function getEvents(
  options: EventListQuery = {},
  /**
   * For a caller that must not wait indefinitely. Honoured only while Next's
   * data cache holds no stale entry for this request: when Next refreshes a
   * stale one during a static render it removes the signal. A caller that
   * needs the deadline to hold regardless has to call from inside
   * unstable_cache, as lib/community-hub.ts does and explains.
   */
  signal?: AbortSignal,
): Promise<EventsPage> {
  const { page = 1, limit = 12 } = options;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (options.when) params.set("when", options.when);
  if (options.from) params.set("from", options.from);
  if (options.to) params.set("to", options.to);
  if (options.category) params.set("category", options.category);
  if (options.format) params.set("format", options.format);
  if (options.province) params.set("province", options.province);
  if (options.city) params.set("city", options.city);

  const response = await apiFetch<PaginatedApiEnvelope<EventRecord[]>>(
    `${PUBLIC_EVENTS}?${params.toString()}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      // The route sends s-maxage=60, so matching that here lets Next hold each
      // results page for the same minute the edge does. In the browser fetch
      // ignores the `next` key.
      next: { revalidate: 60 },
      signal,
    },
  );
  return { events: response.data ?? [], pagination: response.pagination };
}

/**
 * GET /api/v1/events/:id: a published or cancelled event.
 *
 * A draft is a 404 here, and a cancelled event is not, which is the whole
 * point of the status: a link somebody shared has to keep answering and say
 * the event is off, rather than looking like it never existed.
 */
export async function getEventById(id: string): Promise<EventRecord> {
  const response = await apiFetch<ApiEnvelope<EventRecord>>(
    `${PUBLIC_EVENTS}/${id}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      next: { revalidate: 60 },
    },
  );
  return response.data;
}

// ─── Admin ───────────────────────────────────────────────────────────────────

/** GET /api/v1/events/admin/all: every event, drafts included. */
export async function adminListEvents(
  status?: EventStatus,
  page = 1,
  limit = 20,
): Promise<EventsPage> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (status) params.set("status", status);
  const response = await apiFetch<PaginatedApiEnvelope<EventRecord[]>>(
    `${PUBLIC_EVENTS}/admin/all?${params.toString()}`,
    { method: "GET" },
  );
  return { events: response.data ?? [], pagination: response.pagination };
}

/** GET /api/v1/events/admin/:id: one event in any status, for the editor. */
export async function adminGetEvent(id: string): Promise<EventRecord> {
  const response = await apiFetch<ApiEnvelope<EventRecord>>(
    `${PUBLIC_EVENTS}/admin/${id}`,
    { method: "GET" },
  );
  return response.data;
}

/** POST /api/v1/events: create a draft, or publish straight away. */
export async function adminCreateEvent(
  input: CreateEventInput,
): Promise<EventRecord> {
  const response = await apiFetch<ApiEnvelope<EventRecord>>(PUBLIC_EVENTS, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * PATCH /api/v1/events/:id: edit, publish, cancel or reinstate.
 *
 * Send only what changed. null clears an optional field; omitting it leaves
 * the stored value alone. `cancellation_reason` is refused unless `status` is
 * "cancelled" in the same body.
 *
 * `expectedVersion` is the `__v` of the event as this admin loaded it, and it
 * travels as `expected_version` on every update. It is what makes the next
 * paragraph true: without it the API has nothing to compare, the second of
 * two overlapping saves simply wins, and the first admin is never told. It is
 * a required argument for that reason, so that no caller can leave it out by
 * forgetting. It is typed to allow undefined only because EventRecord is
 * shared with the public routes, which do not return a version; every admin
 * route does.
 *
 * Throws an ApiError with status 409 when another admin saved the same event
 * between this one loading it and saving it, and nothing is changed. The
 * caller has to handle that rather than treat it as a generic failure: reload
 * the event, so the admin sees what the other save left and the next attempt
 * quotes the new version.
 *
 * The record that comes back carries the new `__v`. Keep it, or the very next
 * save from the same screen quotes a version this one has just used up.
 */
export async function adminUpdateEvent(
  id: string,
  patch: UpdateEventInput,
  expectedVersion: number | undefined,
): Promise<EventRecord> {
  const response = await apiFetch<ApiEnvelope<EventRecord>>(
    `${PUBLIC_EVENTS}/${id}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...patch, expected_version: expectedVersion }),
    },
  );
  return response.data;
}

/**
 * DELETE /api/v1/events/:id, with an optional reason for the audit log.
 *
 * For mistakes only. An event people may already have seen should be
 * cancelled, which keeps its page answering.
 */
export async function adminDeleteEvent(
  id: string,
  reason?: string,
): Promise<void> {
  // A body on a DELETE is unusual and is what the route's schema expects: the
  // reason is optional there and defaults to an empty object.
  await apiFetch<ApiEnvelope<{ id: string }>>(`${PUBLIC_EVENTS}/${id}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reason ? { reason } : {}),
  });
}
