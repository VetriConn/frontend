/**
 * Event times, and the two conversions nothing else in the codebase needed.
 *
 * An event carries an instant (`starts_at`, `ends_at`) and the IANA zone it is
 * meant to be read in (`timezone`). Those are two different jobs:
 *
 *  1. Writing. The admin form collects a wall time ("2027-03-01T18:00", what
 *     `<input type="datetime-local">` gives) and a zone. The API refuses an
 *     instant without an offset on purpose, because the server would otherwise
 *     read a naive time in its own zone and store the wrong hour. So the form
 *     has to resolve the wall time against the zone itself, correctly on both
 *     sides of a daylight-saving change.
 *  2. Reading. Every surface shows an event in the event's own zone, never the
 *     visitor's. A career fair in Toronto reads 6:00 p.m. to somebody in
 *     Vancouver, because that is the hour they would turn up at.
 *
 * Both conversions go through `Intl.DateTimeFormat`, which is the only zone
 * database in the runtime. Nothing here keeps a table of offsets: the moment
 * one existed it would be a second answer to "when does Ontario change its
 * clocks", and the wrong one within a year or two.
 */

/** The wall-time shape `<input type="datetime-local">` reads and writes. */
const WALL_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?$/;

/*
 * One formatter per zone. Constructing an Intl.DateTimeFormat is the expensive
 * part of every function below, and the admin form resolves both ends of an
 * event on each keystroke.
 */
const PART_FORMATTERS = new Map<string, Intl.DateTimeFormat>();

function partFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = PART_FORMATTERS.get(timeZone);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  PART_FORMATTERS.set(timeZone, formatter);
  return formatter;
}

/** Whether the runtime recognises an IANA zone name. */
export function isKnownTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * The zone's offset from UTC, in minutes, at a given instant.
 *
 * Measured rather than looked up: format the instant in the zone, read the
 * clock face back, and treat that face as though it were UTC. The gap between
 * the two is the offset, daylight saving included, for whatever year the
 * instant falls in.
 */
export function zoneOffsetMinutes(instant: Date, timeZone: string): number {
  const parts = partFormatter(timeZone).formatToParts(instant);
  const field = (type: Intl.DateTimeFormatPartTypes): number => {
    const found = parts.find((part) => part.type === type);
    return found ? Number(found.value) : 0;
  };
  // Some ICU builds spell midnight as hour 24 under hour12: false.
  const hour = field("hour") % 24;
  const face = Date.UTC(
    field("year"),
    field("month") - 1,
    field("day"),
    hour,
    field("minute"),
    field("second"),
  );
  // The clock face has no milliseconds, so compare against a floored instant
  // or every offset comes back a fraction of a minute out.
  const flooredInstant = Math.floor(instant.getTime() / 1000) * 1000;
  return (face - flooredInstant) / 60000;
}

/** The clock face a zone shows at an instant, as "YYYY-MM-DDTHH:mm". */
function wallTimeAt(instantMs: number, timeZone: string): string {
  const parts = partFormatter(timeZone).formatToParts(new Date(instantMs));
  const field = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? "";
  const hour = String(Number(field("hour")) % 24).padStart(2, "0");
  return `${field("year")}-${field("month")}-${field("day")}T${hour}:${field("minute")}`;
}

/**
 * Which offset a clock face means in a zone.
 *
 * Reading the wall time as though it were UTC lands within a day of the right
 * instant, which is close enough to ask the zone for an offset; subtracting
 * that offset and asking again settles a first guess that fell on the wrong
 * side of a clock change. When both passes agree there is nothing more to
 * decide, and that is every wall time but two hours of the year.
 *
 * When they disagree the wall time sits beside a transition, so at most two
 * offsets are in play and the face is either repeated by one of them or
 * skipped by both. Each candidate is checked by converting it back: the one
 * that reproduces the face is the answer, larger offset first so a face the
 * clocks repeat resolves to the earlier of its two instants.
 *
 * A face neither candidate reproduces is one the clocks skip, and no instant
 * has it. Taking the offset in force before the change shifts it onto the hour
 * the clock jumps to, rather than back into the hour before it. That offset is
 * always the smaller of the two, because a spring-forward moves clocks forward
 * and so raises the offset, in either hemisphere.
 */
function resolveOffsetMinutes(
  asIfUtc: number,
  timeZone: string,
  wallTime: string,
): number {
  const first = zoneOffsetMinutes(new Date(asIfUtc), timeZone);
  const second = zoneOffsetMinutes(
    new Date(asIfUtc - first * 60000),
    timeZone,
  );
  if (first === second) return first;

  for (const offset of [Math.max(first, second), Math.min(first, second)]) {
    if (wallTimeAt(asIfUtc - offset * 60000, timeZone) === wallTime) {
      return offset;
    }
  }
  return Math.min(first, second);
}

/** An offset in minutes as ISO 8601 spells it: "-05:00", "+00:00". */
function formatOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? "-" : "+";
  const absolute = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absolute / 60)).padStart(2, "0");
  const minutes = String(absolute % 60).padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

/**
 * A wall time plus a zone, as an ISO 8601 instant carrying its offset.
 *
 * `zonedWallTimeToIso("2027-03-01T18:00", "America/Toronto")` is
 * "2027-03-01T18:00:00-05:00", and the same wall time in July is
 * "-04:00". That difference is the whole reason this function exists: the
 * admin picks a clock face, and which instant it names depends on the date.
 *
 * Returns null for a wall time it cannot read or a zone the runtime does not
 * know, so a half-typed form field never becomes a request.
 *
 * resolveOffsetMinutes below does the work, including the two clock faces each
 * year that are not instants. Those are resolved the way the ECMAScript
 * Temporal proposal calls "compatible", which is also what calendar
 * applications do: a face a spring-forward skips lands on the hour the clock
 * jumps to, and a face a fall-back repeats is read as the first of its two
 * instants.
 */
export function zonedWallTimeToIso(
  wallTime: string,
  timeZone: string,
): string | null {
  const match = WALL_TIME.exec(wallTime.trim());
  if (!match) return null;
  if (!isKnownTimeZone(timeZone)) return null;

  const [, year, month, day, hour, minute] = match;
  const asIfUtc = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    0,
  );
  if (Number.isNaN(asIfUtc)) return null;

  const face = `${year}-${month}-${day}T${hour}:${minute}`;
  const offsetMinutes = resolveOffsetMinutes(asIfUtc, timeZone, face);

  return `${face}:00${formatOffset(offsetMinutes)}`;
}

/**
 * An instant as the wall time it shows in a zone, ready for
 * `<input type="datetime-local">`.
 *
 * The inverse of zonedWallTimeToIso, and what seeds the edit form: the admin
 * who opens an event has to see the clock face they chose, not the equivalent
 * hour in their own zone. Returns an empty string for anything unparseable,
 * because the caller is a controlled input and cannot hold null.
 */
export function isoToZonedWallTime(iso: string, timeZone: string): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return "";
  if (!isKnownTimeZone(timeZone)) return "";
  return wallTimeAt(instant.getTime(), timeZone);
}

/**
 * The zone's short name at an instant ("EST", "EDT", "PST").
 *
 * Shown beside every event time, because "6:00 p.m." without it is ambiguous
 * to the Vancouver reader it is deliberately not being converted for. Falls
 * back to the IANA name when the runtime has no abbreviation for the zone.
 */
export function timeZoneAbbreviation(
  iso: string,
  timeZone: string,
  locale = "en-CA",
): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime()) || !isKnownTimeZone(timeZone)) return "";
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone,
    timeZoneName: "short",
  }).formatToParts(instant);
  return parts.find((part) => part.type === "timeZoneName")?.value ?? timeZone;
}

/**
 * One end of an event, in the event's own zone.
 *
 * `locale` is the reader's, so a French visitor gets "1 mars 2027" and
 * "18 h 00"; `timeZone` is the event's, so both readers get the same hour.
 * Those two being different arguments is the point.
 */
export function formatEventInstant(
  iso: string,
  timeZone: string,
  locale = "en-CA",
): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime()) || !isKnownTimeZone(timeZone)) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(instant);
}

/** Just the date part, for list cards where the time sits on its own line. */
export function formatEventDate(
  iso: string,
  timeZone: string,
  locale = "en-CA",
): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime()) || !isKnownTimeZone(timeZone)) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(instant);
}

/** Just the clock face. */
export function formatEventTime(
  iso: string,
  timeZone: string,
  locale = "en-CA",
): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime()) || !isKnownTimeZone(timeZone)) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(instant);
}

/** Whether both ends of an event fall on the same calendar day in its zone. */
export function isSameZonedDay(
  startIso: string,
  endIso: string,
  timeZone: string,
): boolean {
  const start = isoToZonedWallTime(startIso, timeZone);
  const end = isoToZonedWallTime(endIso, timeZone);
  if (!start || !end) return false;
  return start.slice(0, 10) === end.slice(0, 10);
}

/**
 * An event's range, cut where a card sets its lead apart from the rest.
 *
 * `lead` is when it starts, which is what a reader scans a list for. `rest`
 * carries on from it without a gap and holds everything else: the times, the
 * end, and the zone. Joined in that order they are the line formatEventRange
 * returns, so a card that sets the two in different weights still says, word
 * for word, what the event's own page says.
 */
export interface EventRangeParts {
  lead: string;
  rest: string;
}

/**
 * A `t` scoped to the `Events` namespace, as far as a range needs it:
 * `timeSeparator`, the word between two times on one day, and `dateRange`,
 * the phrase for an event that ends on a later day. `useTranslations` in a
 * client component and `await getTranslations` in a server one both satisfy
 * it, so the words of a range are chosen here and not by each caller.
 */
export type EventRangeTranslator = (
  key: "timeSeparator" | "dateRange",
  values?: Record<string, string>,
) => string;

/**
 * Both ends of an event, with the zone named once.
 *
 * A single-day event collapses to one date and two times, which is how a
 * reader scans it, joined by the catalogue's `timeSeparator` ("to", "à"),
 * never a dash: a dash between two times is read aloud as nothing.
 *
 * An event that ends on a later day, whether it runs for a week or only past
 * midnight, spells both dates out, and is written with a phrase of its own,
 * `dateRange`. It used to borrow the time separator. That reads in English
 * ("... at 6:00 p.m. to Thursday ...") and not in French, where each end
 * already holds the same word between its date and its hour: "lundi 1 mars
 * 2027 à 18 h 00 à jeudi 4 mars 2027 à 17 h 00", one word three times
 * with two meanings. French says "Du ... au ...".
 *
 * This is the one place that decides whether the end date is shown. The list
 * card used to build its own line from the start date and two clock times,
 * and so printed a three-day event as starting and ending at the same hour of
 * the same day.
 *
 * Returns null when either instant or the zone cannot be read.
 */
export function eventRangeParts(
  startIso: string,
  endIso: string,
  timeZone: string,
  t: EventRangeTranslator,
  locale = "en-CA",
): EventRangeParts | null {
  const zone = timeZoneAbbreviation(startIso, timeZone, locale);
  const suffix = zone ? ` ${zone}` : "";

  if (isSameZonedDay(startIso, endIso, timeZone)) {
    const date = formatEventDate(startIso, timeZone, locale);
    const from = formatEventTime(startIso, timeZone, locale);
    const until = formatEventTime(endIso, timeZone, locale);
    if (!date || !from || !until) return null;
    return {
      lead: date,
      rest: `, ${from} ${t("timeSeparator")} ${until}${suffix}`,
    };
  }

  const from = formatEventInstant(startIso, timeZone, locale);
  const until = formatEventInstant(endIso, timeZone, locale);
  if (!from || !until) return null;

  // The lead runs to the end of the start, wherever the phrase puts it, so
  // it takes with it a word the language sets in front ("Du"). A phrase that
  // somehow held no start would leave the whole line as the lead.
  const line = t("dateRange", { start: from, end: until });
  const startsAt = line.indexOf(from);
  const cut = startsAt === -1 ? line.length : startsAt + from.length;
  return { lead: line.slice(0, cut), rest: `${line.slice(cut)}${suffix}` };
}

/**
 * Both ends of an event as one line: eventRangeParts, joined.
 *
 * Returns an empty string for anything unreadable, because its callers print
 * the result and an empty line is what they would show for no date at all.
 */
export function formatEventRange(
  startIso: string,
  endIso: string,
  timeZone: string,
  t: EventRangeTranslator,
  locale = "en-CA",
): string {
  const parts = eventRangeParts(startIso, endIso, timeZone, t, locale);
  return parts ? `${parts.lead}${parts.rest}` : "";
}

/** Whether an event has not finished yet. Matches the API's "upcoming". */
export function isUpcoming(endIso: string, now: Date = new Date()): boolean {
  const end = new Date(endIso);
  if (Number.isNaN(end.getTime())) return false;
  return end.getTime() >= now.getTime();
}
