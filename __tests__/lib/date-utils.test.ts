/**
 * Unit Tests for date formatting helpers
 *
 * Time-sensitive assertions run against a frozen clock so the relative-time
 * buckets ("Just now" / "5m ago" / "3h ago" / "2d ago") are deterministic.
 * Locale-dependent output is compared against the same Intl call rather than
 * a hard-coded string, so these pass under any TZ/locale.
 */

import { createFormatter } from "next-intl";
import type { Locale } from "@/i18n/routing";
import {
  formatRelativeTime,
  formatTime,
  formatFullDateTime,
  formatDate,
  formatMonthYear,
  localizedCalendarDay,
  localizedDay,
} from "@/lib/date-utils";

const NOW = new Date("2026-05-11T12:00:00.000Z");

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A Date that is `ms` milliseconds before the frozen "now". */
const ago = (ms: number) => new Date(NOW.getTime() - ms);

describe("date-utils", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("formatRelativeTime", () => {
    it("should return 'Recently' for undefined", () => {
      expect(formatRelativeTime(undefined)).toBe("Recently");
    });

    it("should return 'Recently' for an empty string", () => {
      expect(formatRelativeTime("")).toBe("Recently");
    });

    it("should return 'Recently' for an unparseable date", () => {
      expect(formatRelativeTime("not-a-date")).toBe("Recently");
    });

    it("should return 'Just now' for the current instant", () => {
      expect(formatRelativeTime(NOW)).toBe("Just now");
    });

    it("should return 'Just now' just under one minute", () => {
      expect(formatRelativeTime(ago(59 * 1000))).toBe("Just now");
    });

    it("should switch to minutes exactly at one minute", () => {
      expect(formatRelativeTime(ago(MINUTE))).toBe("1m ago");
    });

    it("should report minutes below one hour", () => {
      expect(formatRelativeTime(ago(45 * MINUTE))).toBe("45m ago");
    });

    it("should switch to hours exactly at one hour", () => {
      expect(formatRelativeTime(ago(HOUR))).toBe("1h ago");
    });

    it("should report hours below one day", () => {
      expect(formatRelativeTime(ago(23 * HOUR))).toBe("23h ago");
    });

    it("should switch to days exactly at one day", () => {
      expect(formatRelativeTime(ago(DAY))).toBe("1d ago");
    });

    it("should report days below one week", () => {
      expect(formatRelativeTime(ago(6 * DAY))).toBe("6d ago");
    });

    it("should fall back to a locale date at one week and older", () => {
      const oneWeekAgo = ago(7 * DAY);
      expect(formatRelativeTime(oneWeekAgo)).toBe(
        oneWeekAgo.toLocaleDateString(),
      );
    });

    it("should fall back to a locale date for much older dates", () => {
      const old = new Date("2020-01-15T08:30:00.000Z");
      expect(formatRelativeTime(old)).toBe(old.toLocaleDateString());
    });

    it("should accept an ISO string as well as a Date", () => {
      expect(formatRelativeTime(ago(5 * MINUTE).toISOString())).toBe("5m ago");
    });

    it("should treat future dates as 'Just now'", () => {
      const future = new Date(NOW.getTime() + HOUR);
      expect(formatRelativeTime(future)).toBe("Just now");
    });
  });

  describe("formatTime", () => {
    it("should return an empty string for undefined", () => {
      expect(formatTime(undefined)).toBe("");
    });

    it("should return an empty string for an invalid date", () => {
      expect(formatTime("nonsense")).toBe("");
    });

    it("should format a valid date as a locale time", () => {
      const date = new Date("2026-05-11T15:45:00.000Z");
      expect(formatTime(date)).toBe(
        date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      );
    });

    it("should accept an ISO string", () => {
      const iso = "2026-05-11T15:45:00.000Z";
      expect(formatTime(iso)).toBe(formatTime(new Date(iso)));
    });
  });

  describe("formatFullDateTime", () => {
    it("should return 'Recently' for undefined", () => {
      expect(formatFullDateTime(undefined)).toBe("Recently");
    });

    it("should return 'Recently' for an invalid date", () => {
      expect(formatFullDateTime("nope")).toBe("Recently");
    });

    it("should format a valid date as a full locale string", () => {
      const date = new Date("2026-05-11T15:45:00.000Z");
      expect(formatFullDateTime(date)).toBe(date.toLocaleString());
    });
  });

  describe("formatDate", () => {
    it("should return an em-dash placeholder for undefined", () => {
      expect(formatDate(undefined)).toBe("-");
    });

    it("should return an em-dash placeholder for an empty string", () => {
      expect(formatDate("")).toBe("-");
    });

    it("should return an em-dash placeholder for an invalid date", () => {
      expect(formatDate("2026-13-45")).toBe("-");
    });

    it("should format a valid date in the site's readable form", () => {
      const date = new Date("2026-05-11T15:45:00.000Z");
      expect(formatDate(date)).toBe("May 11, 2026");
    });

    it("should accept an ISO string", () => {
      expect(formatDate("2026-05-11T15:45:00.000Z")).toBe("May 11, 2026");
    });
  });

  describe("formatMonthYear", () => {
    it("should return an empty string for missing or invalid values", () => {
      expect(formatMonthYear(undefined)).toBe("");
      expect(formatMonthYear("")).toBe("");
      expect(formatMonthYear("2026-13-45")).toBe("");
    });

    it("should format month and year only", () => {
      expect(formatMonthYear("2026-05-11T15:45:00.000Z")).toBe("May 2026");
    });
  });
});

/**
 * The two a translated page reads. They take next-intl's own date formatter,
 * so these are given the real one, bound to a language and a zone the way
 * the provider binds it.
 */
describe("the localized day helpers", () => {
  const onError = (error: Error) => {
    throw error;
  };
  const formatterIn = (locale: Locale, timeZone: string) =>
    createFormatter({ locale, timeZone, onError }).dateTime;
  const torontoEn = formatterIn("en", "America/Toronto");
  const torontoFr = formatterIn("fr", "America/Toronto");

  describe("localizedDay", () => {
    it("writes an instant as a day in the reader's language", () => {
      expect(localizedDay(torontoEn, "2027-01-02T15:00:00.000Z")).toBe(
        "Jan 2, 2027",
      );
      expect(localizedDay(torontoFr, "2027-01-02T15:00:00.000Z")).toBe(
        "2 janv. 2027",
      );
      expect(localizedDay(torontoFr, new Date("2027-08-14T15:00:00.000Z"))).toBe(
        "14 août 2027",
      );
    });

    it("reads the day in the formatter's zone, not in UTC", () => {
      // Two in the morning UTC on the 3rd is still the evening of the 2nd
      // in Toronto, which is where the site's readers are.
      expect(localizedDay(torontoEn, "2027-01-03T02:00:00.000Z")).toBe(
        "Jan 2, 2027",
      );
    });

    it("is empty for nothing and for what is not a date, so the row can be left out", () => {
      expect(localizedDay(torontoEn, undefined)).toBe("");
      expect(localizedDay(torontoEn, null)).toBe("");
      expect(localizedDay(torontoEn, "")).toBe("");
      expect(localizedDay(torontoEn, "not a date")).toBe("");
    });
  });

  describe("localizedCalendarDay", () => {
    it("writes a stored calendar date in the reader's language", () => {
      expect(localizedCalendarDay(torontoEn, "2027-03-05")).toBe("Mar 5, 2027");
      expect(localizedCalendarDay(torontoFr, "2027-03-05")).toBe("5 mars 2027");
    });

    it("prints the day that was picked, whatever zone the reader is in", () => {
      // A calendar date has no time. Read as midnight and printed in a zone
      // west of UTC it would come out as the day before.
      for (const zone of [
        "America/Halifax",
        "America/Vancouver",
        "Pacific/Auckland",
        "Pacific/Honolulu",
      ]) {
        expect(localizedCalendarDay(formatterIn("en", zone), "2027-01-05")).toBe(
          "Jan 5, 2027",
        );
      }
    });

    it("is empty for anything that is not a calendar date", () => {
      expect(localizedCalendarDay(torontoEn, "")).toBe("");
      expect(localizedCalendarDay(torontoEn, "2027-01-05T12:00:00.000Z")).toBe("");
      expect(localizedCalendarDay(torontoEn, "5 January 2027")).toBe("");
    });
  });
});
