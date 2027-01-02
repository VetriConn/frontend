/**
 * Days, written in the reader's language. Both take next-intl's own
 * formatter, so the month is named in that language and the server and the
 * browser agree on the day.
 */

/**
 * All a day asks of a date format: the three parts it is written with, and
 * the zone when the day must not move with the reader's.
 */
interface DayOptions {
  year: "numeric";
  month: "short";
  day: "numeric";
  timeZone?: "UTC";
}

/** The day as every public page prints it: "Jan 5, 2027", "5 janv. 2027". */
const SHORT_DAY: DayOptions = {
  year: "numeric",
  month: "short",
  day: "numeric",
};

/**
 * A date formatter bound to the reader's language: `useFormatter().dateTime`
 * or `(await getFormatter()).dateTime`. Typed by what is asked of it, as
 * PayNumberFormatter in lib/job-display is. Written with
 * Intl.DateTimeFormatOptions it would not accept next-intl's formatter,
 * whose own option type is the narrower of the two.
 */
export type DayFormatter = (value: Date, options: DayOptions) => string;

/**
 * An instant as a day in the reader's language: the day a listing went up, a
 * deadline, the day a document was uploaded. "" when absent or not a date, so
 * the caller can leave the row out.
 *
 * The zone is the formatter's own, the one the provider carries, which is
 * what keeps a prerendered page and its hydration on the same day.
 */
export function localizedDay(
  formatDateTime: DayFormatter,
  value: string | Date | undefined | null,
): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return formatDateTime(date, SHORT_DAY);
}

/**
 * A calendar date, "2027-01-05", as a day in the reader's language. "" for
 * anything that is not one.
 *
 * A calendar date has no time and no zone, and the formatter has a zone. Read
 * as local midnight and printed in the provider's zone, "2027-01-05" picked
 * in Halifax would come out as the 4th. So it is placed at noon UTC and
 * printed in UTC, where the day is the day that was picked whoever reads it.
 */
export function localizedCalendarDay(
  formatDateTime: DayFormatter,
  value: string,
): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!parts) return "";
  const [, year, month, day] = parts;
  const date = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day), 12),
  );
  if (Number.isNaN(date.getTime())) return "";
  return formatDateTime(date, { ...SHORT_DAY, timeZone: "UTC" });
}
