/**
 * The event form's rules, as pure functions.
 *
 * The API enforces all of these and stays the authority. They are mirrored in
 * the frontend so an admin is told which field is wrong, in words, instead of
 * being handed a bare "Validation failed" after a round trip. Nothing ties
 * the two repositories together, so these tests are what holds the mirror to
 * the shape it was copied from: change a rule in the backend's
 * eventConsistencyErrors and one of these has to change with it.
 */
import {
  adminEventLabel,
  eventConsistencyProblems,
  eventFormProblems,
  isHttpLink,
  richTextWords,
  type EventFormValues,
} from "@/lib/event-fields";

const START = "2027-07-15T18:00:00-04:00";
const END = "2027-07-15T21:00:00-04:00";

const VALID: EventFormValues = {
  title: "Veterans career fair",
  description: "<p>Forty employers.</p>",
  organizer_name: "Royal Canadian Legion",
  format: "in_person",
  starts_at: START,
  ends_at: END,
  city: "Ottawa",
  online_url: "",
  registration_url: "",
  image_url: "",
};

describe("eventConsistencyProblems", () => {
  it("passes an in-person event with a city and an end after its start", () => {
    expect(
      eventConsistencyProblems({
        format: "in_person",
        starts_at: START,
        ends_at: END,
        city: "Ottawa",
      }),
    ).toEqual([]);
  });

  it("flags an end that is not after the start, including an equal one", () => {
    const base = { format: "in_person" as const, city: "Ottawa" };
    expect(
      eventConsistencyProblems({ ...base, starts_at: END, ends_at: START }),
    ).toEqual(["ends_at"]);
    expect(
      eventConsistencyProblems({ ...base, starts_at: START, ends_at: START }),
    ).toEqual(["ends_at"]);
  });

  it("says nothing about the order until both ends parse", () => {
    // A missing start is the form's "required" problem. Reporting the order
    // as well would blame the end time for a start that is not there yet.
    expect(
      eventConsistencyProblems({
        format: "in_person",
        starts_at: "",
        ends_at: END,
        city: "Ottawa",
      }),
    ).toEqual([]);
  });

  it("needs a city unless the event is virtual", () => {
    const base = { starts_at: START, ends_at: END, city: "  " };
    expect(eventConsistencyProblems({ ...base, format: "in_person" })).toEqual([
      "city",
    ]);
    expect(eventConsistencyProblems({ ...base, format: "hybrid" })).toEqual([
      "city",
    ]);
    expect(
      eventConsistencyProblems({
        ...base,
        format: "virtual",
        online_url: "https://example.org",
      }),
    ).toEqual([]);
  });

  it("needs a join or a registration link when virtual, and either will do", () => {
    const base = { format: "virtual" as const, starts_at: START, ends_at: END };
    expect(eventConsistencyProblems(base)).toEqual(["online_url"]);
    expect(
      eventConsistencyProblems({ ...base, online_url: "https://a.example" }),
    ).toEqual([]);
    expect(
      eventConsistencyProblems({
        ...base,
        registration_url: "https://b.example",
      }),
    ).toEqual([]);
  });
});

describe("eventFormProblems", () => {
  it("finds nothing wrong with a complete form", () => {
    expect(eventFormProblems(VALID)).toEqual({});
  });

  it("reports every plainly required field on an empty form", () => {
    expect(
      eventFormProblems({
        ...VALID,
        title: " ",
        description: "",
        organizer_name: "",
        starts_at: null,
        ends_at: null,
      }),
    ).toEqual({
      title: "required",
      description: "required",
      organizer_name: "required",
      starts_at: "required",
      ends_at: "required",
    });
  });

  it("treats a description of markup and no words as empty", () => {
    // What a rich-text editor holds after being typed in and cleared.
    for (const husk of ["<br>", "<p></p>", "<p>&nbsp;</p>", " <p> </p> "]) {
      expect(eventFormProblems({ ...VALID, description: husk })).toEqual({
        description: "required",
      });
    }
  });

  it("names the order problem only once the end time exists", () => {
    expect(eventFormProblems({ ...VALID, ends_at: null })).toEqual({
      ends_at: "required",
    });
    expect(eventFormProblems({ ...VALID, starts_at: END, ends_at: START })).toEqual(
      { ends_at: "end_before_start" },
    );
  });

  it("carries the city and link rules through from the consistency check", () => {
    expect(eventFormProblems({ ...VALID, city: "" })).toEqual({
      city: "needs_city",
    });
    expect(
      eventFormProblems({ ...VALID, format: "virtual", city: "" }),
    ).toEqual({ online_url: "needs_link" });
  });

  it("refuses a link that is not http or https, on all three link fields", () => {
    expect(
      eventFormProblems({
        ...VALID,
        online_url: "zoom.us/j/123",
        registration_url: "javascript:alert(1)",
        image_url: "ftp://example.org/a.png",
      }),
    ).toEqual({
      online_url: "not_a_link",
      registration_url: "not_a_link",
      image_url: "not_a_link",
    });
  });

  it("accepts http and https links, with surrounding whitespace", () => {
    expect(
      eventFormProblems({
        ...VALID,
        online_url: " https://example.org/join ",
        registration_url: "http://example.org/register",
      }),
    ).toEqual({});
  });

  it("puts the shape of a virtual event's link ahead of its absence", () => {
    // Something was typed, so the rule that a link must exist is met; what
    // is wrong is the link itself.
    expect(
      eventFormProblems({
        ...VALID,
        format: "virtual",
        city: "",
        online_url: "not a link",
      }),
    ).toEqual({ online_url: "not_a_link" });
  });
});

describe("isHttpLink", () => {
  it("accepts what the API's own check accepts", () => {
    for (const link of [
      "https://example.org",
      "http://example.org/register?ref=1",
      "https://sub.example.co.uk/path#top",
    ]) {
      expect(isHttpLink(link)).toBe(true);
    }
  });

  it("refuses what the API refuses, so the form can say which field", () => {
    for (const link of [
      // What is left after clearing a pasted link down to the placeholder.
      "https://",
      // A host with no dot is not a domain name.
      "https://intranet/page",
      // Nor is an address.
      "https://192.168.0.1/join",
      "example.org",
      "ftp://example.org",
      "javascript:alert(1)",
      "not a link",
    ]) {
      expect(isHttpLink(link)).toBe(false);
    }
  });
});

describe("richTextWords", () => {
  it("returns the words without the markup", () => {
    expect(richTextWords("<p>Bring <strong>printed</strong> resumes</p>")).toBe(
      "Bring printed resumes",
    );
  });

  it("keeps words in adjacent blocks apart", () => {
    expect(richTextWords("<p>One</p><p>Two</p>")).toBe("One Two");
  });
});

describe("adminEventLabel", () => {
  it("reads every vocabulary code as the console says it", () => {
    expect(adminEventLabel("career-fair")).toBe("Career fair");
    expect(adminEventLabel("in_person")).toBe("In person");
    expect(adminEventLabel("published")).toBe("Published");
  });
});
