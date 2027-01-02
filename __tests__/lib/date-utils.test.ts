/**
 * Unit Tests for date formatting helpers
 *
 * Time-sensitive assertions run against a frozen clock so the relative-time
 * buckets ("Just now" / "5m ago" / "3h ago" / "2d ago") are deterministic.
 * The translators and formatters are next-intl's own over the shipped
 * catalogues.
 */

import { createElement } from "react";
import { createFormatter } from "next-intl";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import type { Locale } from "@/i18n/routing";
import fr from "@/messages/fr";
import { useRelativeTime } from "@/components/dashboard/useRelativeTime";
import { localizedCalendarDay, localizedDay } from "@/lib/date-utils";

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

  /** The hook's formatter, taken from inside the real provider. */
  const relativeIn = (locale: Locale) => {
    let format: ReturnType<typeof useRelativeTime> = () => "";
    function Probe() {
      format = useRelativeTime();
      return null;
    }
    renderWithIntl(createElement(Probe), { locale });
    return format;
  };
  const relative = (value?: string | Date) => relativeIn("en")(value);

  describe("useRelativeTime", () => {
    it("should return 'Recently' for undefined", () => {
      expect(relative(undefined)).toBe("Recently");
    });

    it("should return 'Recently' for an empty string", () => {
      expect(relative("")).toBe("Recently");
    });

    it("should return 'Recently' for an unparseable date", () => {
      expect(relative("not-a-date")).toBe("Recently");
    });

    it("should return 'Just now' for the current instant", () => {
      expect(relative(NOW)).toBe("Just now");
    });

    it("should return 'Just now' just under one minute", () => {
      expect(relative(ago(59 * 1000))).toBe("Just now");
    });

    it("should switch to minutes exactly at one minute", () => {
      expect(relative(ago(MINUTE))).toBe("1m ago");
    });

    it("should report minutes below one hour", () => {
      expect(relative(ago(45 * MINUTE))).toBe("45m ago");
    });

    it("should switch to hours exactly at one hour", () => {
      expect(relative(ago(HOUR))).toBe("1h ago");
    });

    it("should report hours below one day", () => {
      expect(relative(ago(23 * HOUR))).toBe("23h ago");
    });

    it("should switch to days exactly at one day", () => {
      expect(relative(ago(DAY))).toBe("1d ago");
    });

    it("should report days below one week", () => {
      expect(relative(ago(6 * DAY))).toBe("6d ago");
    });

    it("should fall back to a numbered date at one week and older", () => {
      expect(relative(ago(7 * DAY))).toBe("5/4/2026");
    });

    it("should fall back to a date for much older dates", () => {
      expect(relative(new Date("2020-01-15T08:30:00.000Z"))).toBe("1/15/2020");
    });

    it("should accept an ISO string as well as a Date", () => {
      expect(relative(ago(5 * MINUTE).toISOString())).toBe("5m ago");
    });

    it("should treat future dates as 'Just now'", () => {
      const future = new Date(NOW.getTime() + HOUR);
      expect(relative(future)).toBe("Just now");
    });
    it("should speak French, naming the month of an older date", () => {
      const french = relativeIn("fr");
      expect(french(undefined)).toBe(fr.App.hiring.relativeTime.recently);
      expect(french(NOW)).toBe(fr.App.hiring.relativeTime.justNow);
      expect(french(new Date("2020-01-15T08:30:00.000Z"))).toBe(
        "15 janv. 2020",
      );
    });
  });
});

/**
 * The two day helpers. They take next-intl's own date formatter,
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

    it("writes a Date and an ISO string the same way", () => {
      const iso = "2026-05-11T15:45:00.000Z";
      expect(localizedDay(torontoEn, new Date(iso))).toBe("May 11, 2026");
      expect(localizedDay(torontoEn, iso)).toBe("May 11, 2026");
    });

    it("is empty for nothing and for what is not a date, so the row can be left out", () => {
      expect(localizedDay(torontoEn, undefined)).toBe("");
      expect(localizedDay(torontoEn, null)).toBe("");
      expect(localizedDay(torontoEn, "")).toBe("");
      expect(localizedDay(torontoEn, "not a date")).toBe("");
      expect(localizedDay(torontoEn, "2026-13-45")).toBe("");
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
