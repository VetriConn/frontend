"use client";

import { useState } from "react";
import clsx from "clsx";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";
import { EditDialog } from "@/components/ui/EditDialog";
import { FormField } from "@/components/ui/FormField";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { RequiredMark } from "@/components/ui/RequiredMark";
import {
  FIELD_BASE,
  FIELD_ERROR,
  FIELD_HELPER,
  FIELD_LABEL,
  FIELD_WRAPPER,
  fieldBorder,
} from "@/components/ui/fieldStyles";
import { isApiStatus } from "@/lib/api/client";
import { adminCreateEvent, adminUpdateEvent } from "@/lib/api/events";
import {
  EVENT_CATEGORIES,
  EVENT_FORMATS,
  type EventCategory,
  type EventFormat,
  type EventRecord,
  type UpdateEventInput,
} from "@/types/event";
import {
  DEFAULT_EVENT_TIME_ZONE,
  EVENT_TIME_ZONES,
  adminEventLabel,
  eventConsistencyProblems,
} from "@/lib/event-fields";
import {
  isoToZonedWallTime,
  timeZoneAbbreviation,
  zonedWallTimeToIso,
} from "@/lib/event-datetime";
import { regionsFor } from "@/lib/regions";

/**
 * What the form holds while it is being filled in.
 *
 * The two instants are kept as WALL TIMES, the "2027-03-01T18:00" shape
 * `<input type="datetime-local">` reads and writes, and are only resolved
 * against the zone on save. Keeping them as instants instead would mean
 * recomputing both every time the zone changed, and showing an admin who
 * switched from Eastern to Pacific that their 6 p.m. had become 3 p.m.
 * A wall time plus a zone is what the admin is actually choosing.
 */
interface EventFormState {
  title: string;
  description: string;
  category: EventCategory;
  format: EventFormat;
  startsAtWall: string;
  endsAtWall: string;
  timezone: string;
  organizer_name: string;
  venue_name: string;
  address: string;
  city: string;
  state_province: string;
  online_url: string;
  registration_url: string;
  image_url: string;
  publishNow: boolean;
}

const EMPTY: EventFormState = {
  title: "",
  description: "",
  category: "career-fair",
  format: "in_person",
  startsAtWall: "",
  endsAtWall: "",
  timezone: DEFAULT_EVENT_TIME_ZONE,
  organizer_name: "",
  venue_name: "",
  address: "",
  city: "",
  state_province: "",
  online_url: "",
  registration_url: "",
  image_url: "",
  publishNow: false,
};

/** An existing event as form state, reading its times in its own zone. */
function seed(event: EventRecord): EventFormState {
  return {
    title: event.title,
    description: event.description,
    category: event.category,
    format: event.format,
    startsAtWall: isoToZonedWallTime(event.starts_at, event.timezone),
    endsAtWall: isoToZonedWallTime(event.ends_at, event.timezone),
    timezone: event.timezone,
    organizer_name: event.organizer_name,
    venue_name: event.venue_name ?? "",
    address: event.address ?? "",
    city: event.city ?? "",
    state_province: event.state_province ?? "",
    online_url: event.online_url ?? "",
    registration_url: event.registration_url ?? "",
    image_url: event.image_url ?? "",
    // Not a field on an edit: status is changed from the table's own actions,
    // which is also what keeps cancellation_reason out of this form.
    publishNow: false,
  };
}

/**
 * One optional field's place in a PATCH.
 *
 * The three states on the wire are genuinely distinct and the form has to mean
 * exactly one of them: a value sets the field, null CLEARS it, and absence
 * leaves whatever is stored alone. An empty string is none of the three, and
 * the API refuses it outright because every optional text field is min(1).
 * Emptying a field an event already had is therefore a null, which is the
 * whole reason this returns `string | null | undefined` rather than a string.
 */
function optionalPatch(
  next: string,
  previous: string | undefined,
): string | null | undefined {
  const trimmed = next.trim();
  const before = previous ?? "";
  if (trimmed === before) return undefined;
  return trimmed === "" ? null : trimmed;
}

const EventFormDialog = ({
  open,
  event,
  onClose,
  onSaved,
}: {
  open: boolean;
  /** null creates; an event edits it. */
  event: EventRecord | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) => {
  /*
    Seeded once, on mount.

    EventsManager gives this component a fresh `key` every time the dialog is
    opened, so each opening is a new mount and these initialisers run again.
    That is deliberately instead of an effect that reseeds when `event`
    changes: an effect would reseed only when a DIFFERENT event was opened,
    leaving abandoned edits in place for an admin who closed one event and
    reopened the same one, and it would cascade a render on every open.
  */
  const [form, setForm] = useState<EventFormState>(() =>
    event ? seed(event) : EMPTY,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  const set = <K extends keyof EventFormState>(
    key: K,
    value: EventFormState[K],
  ) => setForm((current) => ({ ...current, [key]: value }));

  const startsAt = zonedWallTimeToIso(form.startsAtWall, form.timezone);
  const endsAt = zonedWallTimeToIso(form.endsAtWall, form.timezone);

  /*
    The three cross-field rules, checked here as well as on the server.

    The server runs eventConsistencyErrors on the merged event and is still the
    authority; mirroring them is so an admin is not told by a 400 that a
    virtual event needs a link, after filling in the rest of the form.
  */
  const problems = eventConsistencyProblems({
    format: form.format,
    starts_at: startsAt ?? "",
    ends_at: endsAt ?? "",
    city: form.city,
    online_url: form.online_url,
    registration_url: form.registration_url,
  });
  const problem = (field: string) =>
    problems.includes(field as "city") ? field : undefined;

  const required =
    form.title.trim().length > 0 &&
    form.description.trim().length > 0 &&
    form.organizer_name.trim().length > 0 &&
    startsAt !== null &&
    endsAt !== null;

  const valid = required && problems.length === 0;

  const zoneName = startsAt
    ? timeZoneAbbreviation(startsAt, form.timezone)
    : "";

  const handleSubmit = async () => {
    if (!valid || !startsAt || !endsAt) return;
    setSubmitting(true);
    setError(null);
    setConflict(false);

    try {
      if (!event) {
        await adminCreateEvent({
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          format: form.format,
          starts_at: startsAt,
          ends_at: endsAt,
          organizer_name: form.organizer_name.trim(),
          timezone: form.timezone,
          status: form.publishNow ? "published" : "draft",
          // Create takes no nulls: an optional field that was left blank is
          // simply not sent, which is what "partial" means on that schema.
          ...(form.venue_name.trim() && { venue_name: form.venue_name.trim() }),
          ...(form.address.trim() && { address: form.address.trim() }),
          ...(form.city.trim() && { city: form.city.trim() }),
          ...(form.state_province && { state_province: form.state_province }),
          ...(form.online_url.trim() && { online_url: form.online_url.trim() }),
          ...(form.registration_url.trim() && {
            registration_url: form.registration_url.trim(),
          }),
          ...(form.image_url.trim() && { image_url: form.image_url.trim() }),
        });
        onSaved(
          form.publishNow ? "Event created and published" : "Draft event created",
        );
        return;
      }

      /*
        A PATCH carries only what changed.

        Sending the whole form every time would work and is what a naive
        editor does, but it also means two admins editing different fields of
        the same event overwrite each other's work, because each request
        rewrites every field with whatever its own form held.
      */
      const patch: UpdateEventInput = {};
      if (form.title.trim() !== event.title) patch.title = form.title.trim();
      if (form.description.trim() !== event.description)
        patch.description = form.description.trim();
      if (form.category !== event.category) patch.category = form.category;
      if (form.format !== event.format) patch.format = form.format;
      if (form.timezone !== event.timezone) patch.timezone = form.timezone;
      if (form.organizer_name.trim() !== event.organizer_name)
        patch.organizer_name = form.organizer_name.trim();
      // Compared as instants, so changing only the zone still resends both
      // ends: the same clock face in another zone is a different moment.
      if (startsAt !== event.starts_at) patch.starts_at = startsAt;
      if (endsAt !== event.ends_at) patch.ends_at = endsAt;

      const venue = optionalPatch(form.venue_name, event.venue_name);
      if (venue !== undefined) patch.venue_name = venue;
      const address = optionalPatch(form.address, event.address);
      if (address !== undefined) patch.address = address;
      const city = optionalPatch(form.city, event.city);
      if (city !== undefined) patch.city = city;
      const province = optionalPatch(
        form.state_province,
        event.state_province,
      );
      if (province !== undefined) patch.state_province = province;
      const online = optionalPatch(form.online_url, event.online_url);
      if (online !== undefined) patch.online_url = online;
      const registration = optionalPatch(
        form.registration_url,
        event.registration_url,
      );
      if (registration !== undefined) patch.registration_url = registration;
      const image = optionalPatch(form.image_url, event.image_url);
      if (image !== undefined) patch.image_url = image;

      // The API refuses an empty body ("Send at least one field to change"),
      // and an admin who opened the dialog and changed nothing has not made a
      // mistake, so there is nothing to report and nothing to send.
      if (Object.keys(patch).length === 0) {
        onClose();
        return;
      }

      await adminUpdateEvent(event._id, patch);
      onSaved("Event updated");
    } catch (caught) {
      /*
        409: another admin saved this event in the moment between this request
        loading it and writing it.

        The dialog stays open with every field as the admin left it, which is
        the point. Treating this as a generic failure, or closing on it, is how
        somebody retypes a description they had already written, or walks away
        believing a change landed when it did not.
      */
      if (isApiStatus(caught, 409)) {
        setConflict(true);
      } else {
        setError(
          caught instanceof Error ? caught.message : "Couldn't save the event",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const provinceOptions = [
    { value: "", label: "Not set" },
    ...regionsFor("Canada").map((region) => ({
      value: region.code,
      label: region.name,
    })),
  ];

  return (
    <EditDialog
      isOpen={open}
      size="lg"
      title={event ? "Edit event" : "New event"}
      onClose={onClose}
      onSubmit={handleSubmit}
      isSubmitting={submitting}
      submitLabel={event ? "Save changes" : "Create event"}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="bg-gray-100 text-gray-700 rounded-lg py-2.5 px-5 text-sm font-medium transition-colors hover:bg-gray-200 disabled:opacity-50 min-h-[44px]"
          >
            Cancel
          </button>
          {!event && (
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 mr-auto">
              <input
                type="checkbox"
                checked={form.publishNow}
                onChange={(e) => set("publishNow", e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary/30"
              />
              Publish straight away
            </label>
          )}
          <button
            type="submit"
            disabled={submitting || !valid}
            className="bg-primary text-white rounded-lg py-2.5 px-5 text-sm font-medium transition-colors hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
          >
            {submitting
              ? "Saving..."
              : event
                ? "Save changes"
                : "Create event"}
          </button>
        </>
      }
    >
      {conflict && (
        <div
          className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3"
          role="alert"
        >
          <HiOutlineExclamationTriangle
            className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-sm text-amber-900">
            <p className="font-semibold">
              Somebody else saved this event at the same moment
            </p>
            <p className="mt-1">
              Nothing you typed has been lost. Saving again will go through and
              will overwrite whatever the other change set. Close this dialog
              and reopen the event if you would rather see their version first.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
          role="alert"
        >
          {error}
        </div>
      )}

      <FormField
        label="Title"
        name="title"
        required
        value={form.title}
        onChange={(value) => set("title", value)}
        placeholder="Veterans career fair, Ottawa"
      />

      <div className={FIELD_WRAPPER}>
        <label htmlFor="event-description" className={FIELD_LABEL}>
          Description <RequiredMark />
        </label>
        <RichTextEditor
          id="event-description"
          ariaLabel="Event description"
          value={form.description}
          onChange={(html) => set("description", html)}
          placeholder="What is happening, who it is for, what to bring..."
        />
        <p className={FIELD_HELPER}>
          Formatting is kept. Anything else is stripped when it is saved.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <CustomDropdown
          name="category"
          label="Category"
          required
          placeholder="Choose a category"
          value={form.category}
          onChange={(value) => set("category", value as EventCategory)}
          options={EVENT_CATEGORIES.map((category) => ({
            value: category,
            label: adminEventLabel(category),
          }))}
        />
        <CustomDropdown
          name="format"
          label="Format"
          required
          placeholder="Choose a format"
          value={form.format}
          onChange={(value) => set("format", value as EventFormat)}
          options={EVENT_FORMATS.map((format) => ({
            value: format,
            label: adminEventLabel(format),
          }))}
          helperText={
            form.format === "virtual"
              ? "A virtual event needs a join or registration link."
              : "An event held in person needs a city."
          }
        />
      </div>

      {/*
        The time block, kept together on purpose.

        The zone belongs beside the two times it applies to, because it is what
        they mean: the same "18:00" is a different moment in Halifax and in
        Vancouver. The resolved instant is printed under them so the admin can
        see what is about to be stored, including which side of a daylight
        saving change the date falls on.
      */}
      <fieldset className="mt-2 mb-4 rounded-xl border border-gray-200 p-4">
        <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
          When
        </legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={FIELD_WRAPPER}>
            <label htmlFor="event-starts" className={FIELD_LABEL}>
              Starts <RequiredMark />
            </label>
            <input
              id="event-starts"
              type="datetime-local"
              value={form.startsAtWall}
              onChange={(e) => set("startsAtWall", e.target.value)}
              className={clsx(FIELD_BASE, fieldBorder(false))}
            />
          </div>

          <div className={FIELD_WRAPPER}>
            <label htmlFor="event-ends" className={FIELD_LABEL}>
              Ends <RequiredMark />
            </label>
            <input
              id="event-ends"
              type="datetime-local"
              value={form.endsAtWall}
              onChange={(e) => set("endsAtWall", e.target.value)}
              className={clsx(
                FIELD_BASE,
                fieldBorder(Boolean(problem("ends_at"))),
              )}
              aria-invalid={Boolean(problem("ends_at"))}
              aria-describedby={
                problem("ends_at") ? "event-ends-error" : undefined
              }
            />
            {problem("ends_at") && (
              <p id="event-ends-error" className={FIELD_ERROR}>
                The end has to be after the start.
              </p>
            )}
          </div>
        </div>

        <CustomDropdown
          name="timezone"
          label="Time zone"
          required
          placeholder="Choose a time zone"
          value={form.timezone}
          onChange={(value) => set("timezone", value)}
          options={EVENT_TIME_ZONES.map((zone) => ({
            value: zone.value,
            label: zone.label,
          }))}
          helperText="The zone the event is read in. Readers everywhere see these times, not their own."
        />

        {startsAt && endsAt && (
          <p className={FIELD_HELPER}>
            Stored as {startsAt} to {endsAt}
            {zoneName ? ` (${zoneName})` : ""}.
          </p>
        )}
      </fieldset>

      <FormField
        label="Organizer"
        name="organizer_name"
        required
        value={form.organizer_name}
        onChange={(value) => set("organizer_name", value)}
        placeholder="Royal Canadian Legion"
      />

      <fieldset className="mt-2 mb-4 rounded-xl border border-gray-200 p-4">
        <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Where
        </legend>

        <FormField
          label="Venue"
          name="venue_name"
          optional
          value={form.venue_name}
          onChange={(value) => set("venue_name", value)}
          placeholder="Shaw Centre"
        />
        <FormField
          label="Address"
          name="address"
          optional
          value={form.address}
          onChange={(value) => set("address", value)}
          placeholder="55 Colonel By Drive"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={FIELD_WRAPPER}>
            <label htmlFor="event-city" className={FIELD_LABEL}>
              City {form.format !== "virtual" && <RequiredMark />}
            </label>
            <input
              id="event-city"
              type="text"
              value={form.city}
              onChange={(e) => set("city", e.target.value)}
              placeholder="Ottawa"
              className={clsx(FIELD_BASE, fieldBorder(Boolean(problem("city"))))}
              aria-invalid={Boolean(problem("city"))}
              aria-describedby={
                problem("city") ? "event-city-error" : undefined
              }
            />
            {problem("city") && (
              <p id="event-city-error" className={FIELD_ERROR}>
                An event held in person needs a city.
              </p>
            )}
          </div>

          <CustomDropdown
            name="state_province"
            label="Province"
            placeholder="Not set"
            value={form.state_province}
            onChange={(value) => set("state_province", value)}
            options={provinceOptions}
          />
        </div>
      </fieldset>

      <fieldset className="mt-2 mb-2 rounded-xl border border-gray-200 p-4">
        <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Links
        </legend>

        <div className={FIELD_WRAPPER}>
          <label htmlFor="event-online" className={FIELD_LABEL}>
            Join link
          </label>
          <input
            id="event-online"
            type="url"
            value={form.online_url}
            onChange={(e) => set("online_url", e.target.value)}
            placeholder="https://..."
            className={clsx(
              FIELD_BASE,
              fieldBorder(Boolean(problem("online_url"))),
            )}
            aria-invalid={Boolean(problem("online_url"))}
            aria-describedby={
              problem("online_url") ? "event-online-error" : undefined
            }
          />
          {problem("online_url") && (
            <p id="event-online-error" className={FIELD_ERROR}>
              A virtual event needs a join link or a registration link.
            </p>
          )}
        </div>

        <FormField
          label="Registration link"
          name="registration_url"
          optional
          value={form.registration_url}
          onChange={(value) => set("registration_url", value)}
          placeholder="https://..."
        />
        <FormField
          label="Image link"
          name="image_url"
          optional
          helperText="A link to an image. Nothing uploads one yet."
          value={form.image_url}
          onChange={(value) => set("image_url", value)}
          placeholder="https://..."
        />
      </fieldset>
    </EditDialog>
  );
};

export default EventFormDialog;
