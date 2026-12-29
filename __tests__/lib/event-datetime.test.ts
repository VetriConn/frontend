/**
 * The event time conversions.
 *
 * These are tested because the failure they guard against is silent. An event
 * stored an hour out still renders, still validates, and still looks right to
 * whoever entered it; the only person who finds out is the veteran who turns
 * up at the wrong time. Nothing else in the frontend has had to turn a wall
 * time into an instant, so there was no existing behaviour to lean on either.
 *
 * Toronto and Vancouver are the fixtures throughout: they are where the
 * events are, they observe daylight saving, and they are three hours apart, so
 * a conversion that silently used the runtime's own zone would show up.
 */
import {
  formatEventDate,
  formatEventRange,
  formatEventTime,
  isKnownTimeZone,
  isSameZonedDay,
  isUpcoming,
  isoToZonedWallTime,
  timeZoneAbbreviation,
  zoneOffsetMinutes,
  zonedWallTimeToIso,
} from "@/lib/event-datetime";

const TORONTO = "America/Toronto";
const VANCOUVER = "America/Vancouver";
const HALIFAX = "America/Halifax";
const REGINA = "America/Regina";
const ST_JOHNS = "America/St_Johns";

describe("zonedWallTimeToIso", () => {
  it("stamps a winter wall time with standard time", () => {
    expect(zonedWallTimeToIso("2027-03-01T18:00", TORONTO)).toBe(
      "2027-03-01T18:00:00-05:00",
    );
  });

  it("stamps a summer wall time with daylight time", () => {
    expect(zonedWallTimeToIso("2027-07-15T18:00", TORONTO)).toBe(
      "2027-07-15T18:00:00-04:00",
    );
  });

  it("gives the same clock face a different offset either side of the change", () => {
    // The trap this whole module exists for: one hardcoded offset would be
    // right for half the year.
    const winter = zonedWallTimeToIso("2027-01-10T09:00", TORONTO);
    const summer = zonedWallTimeToIso("2027-06-10T09:00", TORONTO);
    expect(winter).toBe("2027-01-10T09:00:00-05:00");
    expect(summer).toBe("2027-06-10T09:00:00-04:00");
    expect(new Date(winter!).getUTCHours()).toBe(14);
    expect(new Date(summer!).getUTCHours()).toBe(13);
  });

  it("resolves the day before a spring-forward with standard time", () => {
    // 2027-03-14 is the second Sunday in March, when Toronto skips 02:00.
    expect(zonedWallTimeToIso("2027-03-13T23:30", TORONTO)).toBe(
      "2027-03-13T23:30:00-05:00",
    );
  });

  it("resolves the afternoon of a spring-forward with daylight time", () => {
    expect(zonedWallTimeToIso("2027-03-14T14:00", TORONTO)).toBe(
      "2027-03-14T14:00:00-04:00",
    );
  });

  it("resolves a clock face the spring-forward skips to the hour it jumps to", () => {
    // 02:30 never happens in Toronto on this date. Read with the offset in
    // force before the change, it names 07:30 UTC, which the zone shows as
    // 03:30 daylight time: the hour the clock lands on, which is what a
    // calendar application does with the same input.
    const iso = zonedWallTimeToIso("2027-03-14T02:30", TORONTO);
    expect(iso).toBe("2027-03-14T02:30:00-05:00");
    expect(new Date(iso!).toISOString()).toBe("2027-03-14T07:30:00.000Z");
    expect(isoToZonedWallTime(iso!, TORONTO)).toBe("2027-03-14T03:30");
  });

  it("resolves a clock face the fall-back repeats to the first of its instants", () => {
    // 2027-11-07, when Toronto repeats 01:00. The earlier instant is still
    // on daylight time.
    const iso = zonedWallTimeToIso("2027-11-07T01:30", TORONTO);
    expect(iso).toBe("2027-11-07T01:30:00-04:00");
    expect(new Date(iso!).toISOString()).toBe("2027-11-07T05:30:00.000Z");
  });

  it("resolves the hour after a fall-back with standard time", () => {
    expect(zonedWallTimeToIso("2027-11-07T03:00", TORONTO)).toBe(
      "2027-11-07T03:00:00-05:00",
    );
  });

  it("resolves the hour a spring-forward jumps to with daylight time", () => {
    // 03:30 is the first face after the change, and the first guess lands on
    // the other side of it, so this exercises the candidate check rather than
    // the two passes simply agreeing.
    const iso = zonedWallTimeToIso("2027-03-14T03:30", TORONTO);
    expect(iso).toBe("2027-03-14T03:30:00-04:00");
    expect(isoToZonedWallTime(iso!, TORONTO)).toBe("2027-03-14T03:30");
  });

  it("resolves a face after a fall-back whose first guess lands before it", () => {
    const iso = zonedWallTimeToIso("2027-11-07T05:00", TORONTO);
    expect(iso).toBe("2027-11-07T05:00:00-05:00");
    expect(isoToZonedWallTime(iso!, TORONTO)).toBe("2027-11-07T05:00");
  });

  it("reads the same wall time differently in different zones", () => {
    expect(zonedWallTimeToIso("2027-07-15T18:00", VANCOUVER)).toBe(
      "2027-07-15T18:00:00-07:00",
    );
    expect(zonedWallTimeToIso("2027-07-15T18:00", HALIFAX)).toBe(
      "2027-07-15T18:00:00-03:00",
    );
  });

  it("handles a zone that does not observe daylight saving", () => {
    // Saskatchewan stays on central standard time all year.
    expect(zonedWallTimeToIso("2027-01-15T10:00", REGINA)).toBe(
      "2027-01-15T10:00:00-06:00",
    );
    expect(zonedWallTimeToIso("2027-07-15T10:00", REGINA)).toBe(
      "2027-07-15T10:00:00-06:00",
    );
  });

  it("handles a half-hour offset", () => {
    // Newfoundland is UTC-03:30, the case a whole-hour assumption breaks on.
    expect(zonedWallTimeToIso("2027-01-15T10:00", ST_JOHNS)).toBe(
      "2027-01-15T10:00:00-03:30",
    );
    expect(zonedWallTimeToIso("2027-07-15T10:00", ST_JOHNS)).toBe(
      "2027-07-15T10:00:00-02:30",
    );
  });

  it("writes a positive offset with a plus sign", () => {
    expect(zonedWallTimeToIso("2027-07-15T10:00", "Europe/Paris")).toBe(
      "2027-07-15T10:00:00+02:00",
    );
    expect(zonedWallTimeToIso("2027-07-15T10:00", "UTC")).toBe(
      "2027-07-15T10:00:00+00:00",
    );
  });

  it("accepts a wall time that carries seconds", () => {
    expect(zonedWallTimeToIso("2027-07-15T18:00:00", TORONTO)).toBe(
      "2027-07-15T18:00:00-04:00",
    );
  });

  it("tolerates surrounding whitespace", () => {
    expect(zonedWallTimeToIso("  2027-07-15T18:00  ", TORONTO)).toBe(
      "2027-07-15T18:00:00-04:00",
    );
  });

  it("returns null for a half-typed or malformed wall time", () => {
    // What a controlled datetime-local input holds mid-entry. The form must
    // not turn any of these into a request.
    for (const bad of ["", "2027-07-15", "18:00", "2027-7-15T18:00", "nope"]) {
      expect(zonedWallTimeToIso(bad, TORONTO)).toBeNull();
    }
  });

  it("returns null for a zone the runtime does not know", () => {
    expect(zonedWallTimeToIso("2027-07-15T18:00", "Mars/Olympus")).toBeNull();
  });

  it("produces an instant the API's own parser accepts", () => {
    // The backend takes z.iso.datetime({ offset: true }). Anything this
    // returns has to satisfy that, offset and all.
    const iso = zonedWallTimeToIso("2027-03-01T18:00", TORONTO)!;
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    expect(Number.isNaN(new Date(iso).getTime())).toBe(false);
  });
});

describe("isoToZonedWallTime", () => {
  it("round-trips a wall time through an instant and back", () => {
    for (const wall of [
      "2027-01-10T09:00",
      "2027-07-15T18:30",
      "2027-11-07T03:00",
      "2027-12-31T23:59",
    ]) {
      const iso = zonedWallTimeToIso(wall, TORONTO)!;
      expect(isoToZonedWallTime(iso, TORONTO)).toBe(wall);
    }
  });

  it("round-trips in a half-hour zone", () => {
    const iso = zonedWallTimeToIso("2027-07-15T10:00", ST_JOHNS)!;
    expect(isoToZonedWallTime(iso, ST_JOHNS)).toBe("2027-07-15T10:00");
  });

  it("shows the event's hour, not the hour in another zone", () => {
    // A 6 p.m. Toronto event is 3 p.m. in Vancouver. The edit form reads the
    // event's own zone, so the admin sees back what they typed.
    const iso = "2027-07-15T18:00:00-04:00";
    expect(isoToZonedWallTime(iso, TORONTO)).toBe("2027-07-15T18:00");
    expect(isoToZonedWallTime(iso, VANCOUVER)).toBe("2027-07-15T15:00");
  });

  it("renders midnight as hour 00", () => {
    const iso = zonedWallTimeToIso("2027-07-15T00:00", TORONTO)!;
    expect(isoToZonedWallTime(iso, TORONTO)).toBe("2027-07-15T00:00");
  });

  it("returns an empty string rather than null, since it seeds an input", () => {
    expect(isoToZonedWallTime("not a date", TORONTO)).toBe("");
    expect(isoToZonedWallTime("2027-07-15T18:00:00-04:00", "Mars/Olympus")).toBe(
      "",
    );
  });
});

describe("zoneOffsetMinutes", () => {
  it("measures standard and daylight offsets", () => {
    expect(zoneOffsetMinutes(new Date("2027-01-15T12:00:00Z"), TORONTO)).toBe(
      -300,
    );
    expect(zoneOffsetMinutes(new Date("2027-07-15T12:00:00Z"), TORONTO)).toBe(
      -240,
    );
  });

  it("measures a half-hour offset", () => {
    expect(zoneOffsetMinutes(new Date("2027-01-15T12:00:00Z"), ST_JOHNS)).toBe(
      -210,
    );
  });

  it("is zero for UTC", () => {
    expect(zoneOffsetMinutes(new Date("2027-01-15T12:00:00Z"), "UTC")).toBe(0);
  });

  it("is unaffected by milliseconds on the instant", () => {
    expect(
      zoneOffsetMinutes(new Date("2027-01-15T12:00:00.750Z"), TORONTO),
    ).toBe(-300);
  });
});

describe("display helpers", () => {
  const SIX_PM_TORONTO = "2027-07-15T18:00:00-04:00";

  it("shows an event in its own zone whatever the reader's zone", () => {
    expect(formatEventTime(SIX_PM_TORONTO, TORONTO)).toMatch(/6:00/);
    // The same instant, read in the event's zone, is still 6 p.m. Asking for
    // Vancouver is what a viewer-zone bug would effectively do.
    expect(formatEventTime(SIX_PM_TORONTO, VANCOUVER)).toMatch(/3:00/);
  });

  it("formats the date in the reader's language", () => {
    expect(formatEventDate(SIX_PM_TORONTO, TORONTO, "en-CA")).toContain("July");
    expect(formatEventDate(SIX_PM_TORONTO, TORONTO, "fr-CA")).toContain(
      "juillet",
    );
  });

  it("names the zone", () => {
    expect(timeZoneAbbreviation(SIX_PM_TORONTO, TORONTO, "en-CA")).toBe("EDT");
    expect(
      timeZoneAbbreviation("2027-01-15T18:00:00-05:00", TORONTO, "en-CA"),
    ).toBe("EST");
  });

  it("collapses a single-day range to one date and two times", () => {
    const line = formatEventRange(
      SIX_PM_TORONTO,
      "2027-07-15T21:00:00-04:00",
      TORONTO,
      "to",
      "en-CA",
    );
    expect(line).toBe("July 15, 2027, 6:00 p.m. to 9:00 p.m. EDT");
  });

  it("spells out both dates for a multi-day range", () => {
    const line = formatEventRange(
      SIX_PM_TORONTO,
      "2027-07-17T21:00:00-04:00",
      TORONTO,
      "to",
      "en-CA",
    );
    expect(line).toContain("July 15, 2027");
    expect(line).toContain("July 17, 2027");
    expect(line).toContain(" to ");
  });

  it("decides same-day by the event's zone, not UTC", () => {
    // 10 p.m. and 11 p.m. on the 15th in Toronto are the 16th in UTC. Judging
    // this on UTC dates would print two dates for one evening.
    expect(
      isSameZonedDay(
        "2027-07-15T22:00:00-04:00",
        "2027-07-15T23:00:00-04:00",
        TORONTO,
      ),
    ).toBe(true);
    expect(
      isSameZonedDay(
        "2027-07-15T22:00:00-04:00",
        "2027-07-16T01:00:00-04:00",
        TORONTO,
      ),
    ).toBe(false);
  });

  it("returns an empty string for an unusable instant or zone", () => {
    expect(formatEventTime("nope", TORONTO)).toBe("");
    expect(formatEventDate(SIX_PM_TORONTO, "Mars/Olympus")).toBe("");
    expect(
      formatEventRange(SIX_PM_TORONTO, "nope", TORONTO, "to", "en-CA"),
    ).toBe("");
  });
});

describe("isUpcoming", () => {
  const NOW = new Date("2027-07-15T19:00:00Z");

  it("counts an event already under way, matching the API", () => {
    // The API's "upcoming" is ends_at >= now, so somebody can still turn up
    // to something that started an hour ago.
    expect(isUpcoming("2027-07-15T21:00:00Z", NOW)).toBe(true);
  });

  it("does not count a finished event", () => {
    expect(isUpcoming("2027-07-15T18:00:00Z", NOW)).toBe(false);
  });

  it("is false for an unparseable end", () => {
    expect(isUpcoming("nope", NOW)).toBe(false);
  });
});

describe("isKnownTimeZone", () => {
  it("accepts the Canadian zones the form offers", () => {
    for (const zone of [TORONTO, VANCOUVER, HALIFAX, REGINA, ST_JOHNS, "UTC"]) {
      expect(isKnownTimeZone(zone)).toBe(true);
    }
  });

  it("rejects an invented one", () => {
    expect(isKnownTimeZone("Mars/Olympus")).toBe(false);
  });
});
