"use client";

import { useEffect, useRef, useState } from "react";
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
import {
  adminCreateEvent,
  adminGetEvent,
  adminUpdateEvent,
} from "@/lib/api/events";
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
  EVENT_FORM_FIELDS,
  EVENT_TIME_ZONES,
  adminEventLabel,
  eventFormProblems,
  type EventFormField,
  type EventFormProblem,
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
 * An admin's unsaved edits, carried onto a newer copy of the event.
 *
 * Used when a save is refused because the event changed underneath the
 * dialog. `loaded` is the form as it was seeded and `latest` is the form the
 * newer copy would seed. A field the admin changed keeps what they typed; a
 * field they left alone takes the newer value. That is the only merge that
 * loses nothing: keeping the whole form would quietly put back every field
 * the other admin had just changed, and reseeding the whole form would throw
 * away what this one had typed.
 */
function rebase(
  form: EventFormState,
  loaded: EventFormState,
  latest: EventFormState,
): EventFormState {
  const next = { ...latest };
  const keep = <K extends keyof EventFormState>(key: K) => {
    if (form[key] !== loaded[key]) next[key] = form[key];
  };
  (Object.keys(form) as (keyof EventFormState)[]).forEach(keep);
  return next;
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

/** The sentence for each problem a field can have. */
const PROBLEM_COPY: Record<
  EventFormField,
  Partial<Record<EventFormProblem, string>>
> = {
  title: { required: "Give the event a title." },
  organizer_name: { required: "Say who is organizing it." },
  description: { required: "Add a description." },
  starts_at: { required: "Choose when it starts." },
  ends_at: {
    required: "Choose when it ends.",
    end_before_start: "The end has to be after the start.",
  },
  city: { needs_city: "An event held in person needs a city." },
  online_url: {
    needs_link: "A virtual event needs a join link or a registration link.",
    not_a_link: "Use a full link that starts with https:// or http://.",
  },
  registration_url: {
    not_a_link: "Use a full link that starts with https:// or http://.",
  },
  image_url: {
    not_a_link: "Use a full link that starts with https:// or http://.",
  },
};

/** The element to send focus to for each field, when a save is refused. */
const FIELD_ELEMENT_ID: Record<EventFormField, string> = {
  title: "field-title",
  organizer_name: "field-organizer_name",
  description: "event-description",
  starts_at: "event-starts",
  ends_at: "event-ends",
  city: "field-city",
  online_url: "field-online_url",
  registration_url: "field-registration_url",
  image_url: "field-image_url",
};

const EventFormDialog = ({
  open,
  event,
  onClose,
  onSaved,
  onReloaded,
}: {
  open: boolean;
  /** null creates; an event edits it. */
  event: EventRecord | null;
  onClose: () => void;
  /** The save went through. `saved` is the record as the API now holds it. */
  onSaved: (message: string, saved: EventRecord) => void;
  /**
   * The event had changed since `event` was loaded, and this is its newest
   * copy. The dialog carries on from it; the caller should too.
   */
  onReloaded: (latest: EventRecord) => void;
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
  /*
    The event as the API last showed it to this dialog: what a save is
    compared against to find what changed, and whose version the save quotes.

    It starts as the `event` prop and is replaced when a save is refused as a
    conflict, by the copy fetched in answer. Held here rather than read from
    the prop because the prop is the row the table had when the dialog opened,
    and after a conflict that row is exactly what is out of date.
  */
  const [stored, setStored] = useState<EventRecord | null>(event);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  /*
    Bring a refused save's explanation into view.

    Both notices sit at the top of a form that is taller than the dialog, and
    Save is pressed from the bottom of it. Without this the dialog simply did
    not close, and the reason was a screen's scroll away.
  */
  const noticeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (conflict || error) noticeRef.current?.scrollIntoView({ block: "nearest" });
  }, [conflict, error]);

  /*
    When a field's problem is shown.

    Not from the moment the dialog opens. A new event starts with an empty
    form, and an empty form breaks half the rules at once: it used to open
    with the City field already red, telling the admin off for something they
    had not been given the chance to do. A problem is shown once the admin has
    been to the field and left it, or once they have tried to save.

    Which is why Save is not disabled while the form is invalid. A disabled
    button cannot be pressed, so there would be no attempt to hang "now show
    everything" on, and a long form with one bad field off-screen would sit
    there with a grey button and no word of why. Pressing Save on an invalid
    form shows every problem and moves to the first one instead.
  */
  const [touched, setTouched] = useState<ReadonlySet<EventFormField>>(
    () => new Set(),
  );
  const [attempted, setAttempted] = useState(false);

  const touch = (field: EventFormField) =>
    setTouched((current) =>
      current.has(field) ? current : new Set(current).add(field),
    );

  /**
   * A blur handler for a wrapper around a field, since FormField takes no
   * onBlur of its own and React's onBlur bubbles.
   *
   * It counts only focus LEAVING the wrapper. The description's wrapper also
   * holds the editor's six toolbar buttons, which come before the editor in
   * the tab order, so a plain bubbling blur marked the description as visited
   * the moment a keyboard user tabbed from Bold to Italic, and showed its
   * error before they had reached the box they were being told to fill.
   */
  const leaving =
    (field: EventFormField) => (event: React.FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) touch(field);
    };

  const set = <K extends keyof EventFormState>(
    key: K,
    value: EventFormState[K],
  ) => setForm((current) => ({ ...current, [key]: value }));

  const startsAt = zonedWallTimeToIso(form.startsAtWall, form.timezone);
  const endsAt = zonedWallTimeToIso(form.endsAtWall, form.timezone);

  /*
    Everything the API would refuse, by field, checked here as well as there.
    The server runs its own rules on the merged event and is still the
    authority; mirroring them is so an admin is not told by a bare 400 that a
    virtual event needs a link, after filling in the rest of the form.
  */
  const problems = eventFormProblems({
    title: form.title,
    description: form.description,
    organizer_name: form.organizer_name,
    format: form.format,
    starts_at: startsAt,
    ends_at: endsAt,
    city: form.city,
    online_url: form.online_url,
    registration_url: form.registration_url,
    image_url: form.image_url,
  });
  const valid = Object.keys(problems).length === 0;

  /** The sentence to show under a field right now, if any. */
  const shown = (field: EventFormField): string | undefined => {
    const problem = problems[field];
    if (!problem) return undefined;
    if (!attempted && !touched.has(field)) return undefined;
    return PROBLEM_COPY[field][problem];
  };

  const zoneName = startsAt
    ? timeZoneAbbreviation(startsAt, form.timezone)
    : "";
  const virtual = form.format === "virtual";

  /**
   * A save was refused because the event changed underneath this dialog.
   * Fetch it as it stands now and carry on from that copy.
   */
  const reloadAfterConflict = async (loaded: EventRecord) => {
    try {
      const latest = await adminGetEvent(loaded._id);
      setForm((current) => rebase(current, seed(loaded), seed(latest)));
      setStored(latest);
      setConflict(true);
      onReloaded(latest);
    } catch {
      // The newer copy could not be fetched: the event may have been deleted,
      // or the request failed. Either way there is nothing to carry on from,
      // and saving again would only be refused again, so say that plainly.
      setError(
        "Somebody else changed this event while you were editing it, and its latest version could not be loaded. Nothing you typed has been lost, but it cannot be saved from here. Close this dialog and open the event again.",
      );
    }
  };

  const handleSubmit = async () => {
    if (!valid || !startsAt || !endsAt) {
      setAttempted(true);
      // To the first field in trouble, in the order they sit on screen, so a
      // problem below the fold is brought into view rather than left for the
      // admin to go looking for.
      const first = EVENT_FORM_FIELDS.find((field) => problems[field]);
      const target = first
        ? document.getElementById(FIELD_ELEMENT_ID[first])
        : null;
      target?.scrollIntoView({ block: "center" });
      target?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    setConflict(false);

    try {
      if (!stored) {
        const created = await adminCreateEvent({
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
          created,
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
      if (form.title.trim() !== stored.title) patch.title = form.title.trim();
      if (form.description.trim() !== stored.description)
        patch.description = form.description.trim();
      if (form.category !== stored.category) patch.category = form.category;
      if (form.format !== stored.format) patch.format = form.format;
      if (form.timezone !== stored.timezone) patch.timezone = form.timezone;
      if (form.organizer_name.trim() !== stored.organizer_name)
        patch.organizer_name = form.organizer_name.trim();
      /*
        Compared as INSTANTS, by Date.parse, never as strings.

        The form spells an instant with its offset ("...T18:00:00-04:00") and
        the API spells the same instant in UTC ("...T22:00:00.000Z"), because
        it stores a Date and serializes it. Compared as strings the two never
        match, so every save, including one that changed nothing, resent both
        ends and reported an update. Compared as instants, changing only the
        zone still resends both: the same clock face in another zone is a
        different moment.
      */
      if (Date.parse(startsAt) !== Date.parse(stored.starts_at))
        patch.starts_at = startsAt;
      if (Date.parse(endsAt) !== Date.parse(stored.ends_at))
        patch.ends_at = endsAt;

      const venue = optionalPatch(form.venue_name, stored.venue_name);
      if (venue !== undefined) patch.venue_name = venue;
      const address = optionalPatch(form.address, stored.address);
      if (address !== undefined) patch.address = address;
      const city = optionalPatch(form.city, stored.city);
      if (city !== undefined) patch.city = city;
      const province = optionalPatch(
        form.state_province,
        stored.state_province,
      );
      if (province !== undefined) patch.state_province = province;
      const online = optionalPatch(form.online_url, stored.online_url);
      if (online !== undefined) patch.online_url = online;
      const registration = optionalPatch(
        form.registration_url,
        stored.registration_url,
      );
      if (registration !== undefined) patch.registration_url = registration;
      const image = optionalPatch(form.image_url, stored.image_url);
      if (image !== undefined) patch.image_url = image;

      // The API refuses an empty body ("Send at least one field to change"),
      // and an admin who opened the dialog and changed nothing has not made a
      // mistake, so there is nothing to report and nothing to send.
      if (Object.keys(patch).length === 0) {
        onClose();
        return;
      }

      // The version this dialog last saw, so the API can refuse the save if
      // the event has been saved since instead of writing over that.
      const saved = await adminUpdateEvent(stored._id, patch, stored.__v);
      onSaved("Event updated", saved);
    } catch (caught) {
      /*
        409: another admin saved this event between this dialog loading it and
        writing it. The API changed nothing.

        The dialog stays open, which is the point. Treating this as a generic
        failure, or closing on it, is how somebody retypes a description they
        had already written, or walks away believing a change landed when it
        did not.

        It also fetches the event as it stands now and carries on from that:
        the fields this admin changed keep what they typed, and the rest take
        the newer values (see rebase). Saving again then quotes the new
        version and sends only this admin's own changes, so it goes through
        without undoing the other save. Retrying with the old version would
        be refused for ever.
      */
      if (stored && isApiStatus(caught, 409)) {
        await reloadAfterConflict(stored);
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

  const descriptionError = shown("description");
  const startsError = shown("starts_at");
  const endsError = shown("ends_at");

  return (
    <EditDialog
      isOpen={open}
      size="lg"
      title={event ? "Edit event" : "New event"}
      onClose={onClose}
      onSubmit={handleSubmit}
      isSubmitting={submitting}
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
            disabled={submitting}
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
      <div ref={noticeRef}>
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
                Somebody else changed this event while you were editing it
              </p>
              <p className="mt-1">
                Your changes were not saved, and nothing you typed has been
                lost. The fields you changed are as you left them. Every other
                field now shows the latest saved version. Check the event over,
                then save again.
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
      </div>

      {/* What it is and who is behind it, then the detail. Blur is caught on
          a wrapper because FormField takes no onBlur of its own, and React's
          onBlur bubbles. */}
      <div onBlur={leaving("title")}>
        <FormField
          label="Title"
          name="title"
          required
          value={form.title}
          onChange={(value) => set("title", value)}
          placeholder="Veterans career fair, Ottawa"
          error={shown("title")}
        />
      </div>

      <div onBlur={leaving("organizer_name")}>
        <FormField
          label="Organizer"
          name="organizer_name"
          required
          value={form.organizer_name}
          onChange={(value) => set("organizer_name", value)}
          placeholder="Royal Canadian Legion"
          error={shown("organizer_name")}
        />
      </div>

      <div className={FIELD_WRAPPER} onBlur={leaving("description")}>
        <label htmlFor="event-description" className={FIELD_LABEL}>
          Description <RequiredMark />
        </label>
        <RichTextEditor
          id="event-description"
          ariaLabel="Event description"
          value={form.description}
          onChange={(html) => set("description", html)}
          placeholder="What is happening, who it is for, what to bring..."
          hasError={Boolean(descriptionError)}
          // Whichever line is under the editor is its description, so a
          // screen reader hears the problem with the field it belongs to and
          // not only as a passing alert.
          describedBy={
            descriptionError
              ? "event-description-error"
              : "event-description-helper"
          }
        />
        {descriptionError ? (
          <p id="event-description-error" className={FIELD_ERROR} role="alert">
            {descriptionError}
          </p>
        ) : (
          <p id="event-description-helper" className={FIELD_HELPER}>
            Formatting is kept. Anything else is stripped when it is saved.
          </p>
        )}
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
        {/* No helper text here. It used to carry the city and link rules,
            which put each sentence on screen twice: once under this dropdown
            and once under the field the rule is about. The rule now lives on
            its own field, as a mark on the label and a message when it is
            broken. */}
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
              onBlur={() => touch("starts_at")}
              className={clsx(FIELD_BASE, fieldBorder(Boolean(startsError)))}
              aria-invalid={Boolean(startsError)}
              aria-describedby={startsError ? "event-starts-error" : undefined}
            />
            {startsError && (
              <p id="event-starts-error" className={FIELD_ERROR} role="alert">
                {startsError}
              </p>
            )}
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
              onBlur={() => touch("ends_at")}
              className={clsx(FIELD_BASE, fieldBorder(Boolean(endsError)))}
              aria-invalid={Boolean(endsError)}
              aria-describedby={endsError ? "event-ends-error" : undefined}
            />
            {endsError && (
              <p id="event-ends-error" className={FIELD_ERROR} role="alert">
                {endsError}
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
          {/* Required for an event people travel to, optional for one they
              do not, and the label says which. */}
          <div onBlur={leaving("city")}>
            <FormField
              label="City"
              name="city"
              required={!virtual}
              optional={virtual}
              value={form.city}
              onChange={(value) => set("city", value)}
              placeholder="Ottawa"
              error={shown("city")}
            />
          </div>

          <CustomDropdown
            name="state_province"
            label="Province"
            optional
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

        {/*
          A virtual event needs this link or the registration one, so in that
          mode it is not marked optional and carries the rule as its helper.
          FormField swaps a helper for an error when there is one, so the
          sentence is on screen once whichever state the field is in.
        */}
        <div onBlur={leaving("online_url")}>
          <FormField
            label="Join link"
            name="online_url"
            optional={!virtual}
            value={form.online_url}
            onChange={(value) => set("online_url", value)}
            placeholder="https://..."
            helperText={
              virtual
                ? "A virtual event needs a join link or a registration link."
                : undefined
            }
            error={shown("online_url")}
          />
        </div>

        <div onBlur={leaving("registration_url")}>
          <FormField
            label="Registration link"
            name="registration_url"
            optional
            value={form.registration_url}
            onChange={(value) => set("registration_url", value)}
            placeholder="https://..."
            error={shown("registration_url")}
          />
        </div>

        <div onBlur={leaving("image_url")}>
          <FormField
            label="Image link"
            name="image_url"
            optional
            helperText="A link to an image. Nothing uploads one yet."
            value={form.image_url}
            onChange={(value) => set("image_url", value)}
            placeholder="https://..."
            error={shown("image_url")}
          />
        </div>
      </fieldset>
    </EditDialog>
  );
};

export default EventFormDialog;
