/**
 * The event form's behaviour, as an admin meets it.
 *
 * Each test here is a defect the form shipped with or a rule that is easy to
 * get backwards: it opened already showing an error, it said one sentence
 * twice, it left optional fields unmarked, and an edit has to send only what
 * changed, with null for a field that was emptied.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import EventFormDialog from "@/components/pages/admin/EventFormDialog";
import { adminCreateEvent, adminUpdateEvent } from "@/lib/api/events";
import { ApiError } from "@/lib/api/client";
import type { EventRecord } from "@/types/event";

jest.mock("@/lib/api/events", () => ({
  adminCreateEvent: jest.fn(),
  adminUpdateEvent: jest.fn(),
}));

const createEvent = adminCreateEvent as jest.MockedFunction<
  typeof adminCreateEvent
>;
const updateEvent = adminUpdateEvent as jest.MockedFunction<
  typeof adminUpdateEvent
>;

const CITY_RULE = "An event held in person needs a city.";

const EXISTING: EventRecord = {
  _id: "evt_1",
  title: "Veterans career fair",
  description: "<p>Forty employers.</p>",
  category: "career-fair",
  format: "in_person",
  status: "published",
  // In UTC with a Z, which is how the API really returns an instant: it
  // stores a Date and serializes it. An earlier fixture used the offset form
  // the frontend sends, which no response ever carries, and it hid a bug: the
  // form compared the two spellings as strings, so they never matched and
  // every save resent both times.
  starts_at: "2027-07-15T22:00:00.000Z",
  ends_at: "2027-07-16T01:00:00.000Z",
  timezone: "America/Toronto",
  organizer_name: "Royal Canadian Legion",
  venue_name: "Shaw Centre",
  city: "Ottawa",
  state_province: "ON",
};

function open(event: EventRecord | null = null) {
  const onClose = jest.fn();
  const onSaved = jest.fn();
  render(
    <EventFormDialog open event={event} onClose={onClose} onSaved={onSaved} />,
  );
  return { onClose, onSaved };
}

const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const type = (id: string, value: string) =>
  fireEvent.change(field(id), { target: { value } });
const invalidFields = () =>
  [...document.querySelectorAll('[aria-invalid="true"]')].map((el) => el.id);

beforeAll(() => {
  // jsdom has no layout, so it has no scrollIntoView.
  Element.prototype.scrollIntoView = jest.fn();
});

beforeEach(() => {
  createEvent.mockReset();
  updateEvent.mockReset();
});

describe("EventFormDialog", () => {
  it("opens a new event with no field marked wrong", () => {
    open();
    expect(invalidFields()).toEqual([]);
    expect(screen.queryByText(CITY_RULE)).not.toBeInTheDocument();
    expect(screen.queryAllByRole("alert")).toEqual([]);
  });

  it("leaves Save pressable on an invalid form, so pressing it can explain", () => {
    open();
    expect(screen.getByRole("button", { name: "Create event" })).toBeEnabled();
  });

  it("shows a field's problem once the admin has been to it and left", () => {
    open();
    fireEvent.blur(field("field-city"));
    expect(screen.getByText(CITY_RULE)).toBeInTheDocument();
    // Only the field that was visited. The rest of the empty form stays quiet.
    expect(invalidFields()).toEqual(["field-city"]);
  });

  it("shows every problem, and goes to the first, when Save is pressed", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Create event" }));

    expect(createEvent).not.toHaveBeenCalled();
    expect(invalidFields()).toEqual([
      "field-title",
      "field-organizer_name",
      "event-description",
      "event-starts",
      "event-ends",
      "field-city",
    ]);
    expect(screen.getByText("Add a description.")).toBeInTheDocument();
    expect(field("field-title")).toHaveFocus();
  });

  it("says the city rule once, not once under Format and again under City", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Create event" }));
    expect(screen.getAllByText(CITY_RULE)).toHaveLength(1);
  });

  it("marks the optional fields, including the dropdown and the join link", () => {
    open();
    const label = (id: string) =>
      document.querySelector(`label[for="${id}"]`)?.textContent;
    expect(label("field-online_url")).toBe("Join link(optional)");
    expect(label("field-registration_url")).toBe("Registration link(optional)");
    expect(label("state_province")).toBe("Province(optional)");
    // A city is required for an event people travel to.
    expect(label("field-city")).not.toContain("(optional)");
  });

  it("refuses a link that is not a full address before it reaches the API", () => {
    open(EXISTING);
    type("field-registration_url", "example.org/register");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateEvent).not.toHaveBeenCalled();
    expect(
      screen.getByText("Use a full link that starts with https:// or http://."),
    ).toBeInTheDocument();
  });

  it("creates with instants that carry the chosen zone's offset", async () => {
    createEvent.mockResolvedValue(EXISTING);
    const { onSaved } = open();

    type("field-title", "Summer hiring fair");
    type("field-organizer_name", "Vetriconn");
    const editor = screen.getByRole("textbox", { name: "Event description" });
    editor.innerHTML = "<p>Bring a resume.</p>";
    fireEvent.input(editor);
    type("event-starts", "2027-07-15T18:00");
    type("event-ends", "2027-07-15T21:00");
    type("field-city", "Ottawa");
    fireEvent.click(screen.getByRole("button", { name: "Create event" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(createEvent).toHaveBeenCalledWith({
      title: "Summer hiring fair",
      description: "<p>Bring a resume.</p>",
      category: "career-fair",
      format: "in_person",
      // July in Toronto is daylight time. A naive "2027-07-15T18:00" here is
      // the bug the whole datetime helper exists to prevent.
      starts_at: "2027-07-15T18:00:00-04:00",
      ends_at: "2027-07-15T21:00:00-04:00",
      organizer_name: "Vetriconn",
      timezone: "America/Toronto",
      status: "draft",
      city: "Ottawa",
    });
  });

  it("sends only what changed on an edit, and null for a field that was emptied", async () => {
    updateEvent.mockResolvedValue(EXISTING);
    const { onSaved } = open(EXISTING);

    type("field-title", "Veterans career fair 2027");
    type("field-venue_name", "");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith("Event updated"));
    expect(updateEvent).toHaveBeenCalledWith("evt_1", {
      title: "Veterans career fair 2027",
      venue_name: null,
    });
  });

  it("shows the stored instant as the wall time in the event's own zone", () => {
    open(EXISTING);
    // 22:00 UTC is 6 p.m. in Toronto in July, whatever zone this test runs in.
    expect(field("event-starts")).toHaveValue("2027-07-15T18:00");
    expect(field("event-ends")).toHaveValue("2027-07-15T21:00");
  });

  it("does not show the description's problem while focus is still in its toolbar", () => {
    open();
    const bold = screen.getByRole("button", { name: "Bold" });
    const italic = screen.getByRole("button", { name: "Italic" });
    // Tabbing from one toolbar button to the next: focus has not left the field.
    fireEvent.blur(bold, { relatedTarget: italic });
    expect(screen.queryByText("Add a description.")).not.toBeInTheDocument();

    // Leaving the field altogether is what counts as having been to it.
    fireEvent.blur(italic, { relatedTarget: field("field-title") });
    expect(screen.getByText("Add a description.")).toBeInTheDocument();
  });

  it("ties the description's problem to the editor for a screen reader", () => {
    open();
    const editor = screen.getByRole("textbox", { name: "Event description" });
    expect(editor).not.toHaveAttribute("aria-invalid");
    expect(editor).toHaveAttribute("aria-describedby", "event-description-helper");

    fireEvent.click(screen.getByRole("button", { name: "Create event" }));
    expect(editor).toHaveAttribute("aria-invalid", "true");
    expect(editor).toHaveAttribute("aria-describedby", "event-description-error");
    expect(document.getElementById("event-description-error")).toHaveTextContent(
      "Add a description.",
    );
  });

  it("closes without a request when nothing was changed", () => {
    const { onClose } = open(EXISTING);
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(updateEvent).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("keeps the dialog and the typed values when the save conflicts", async () => {
    updateEvent.mockRejectedValue(
      new ApiError(409, "This event was changed by someone else."),
    );
    const { onClose, onSaved } = open(EXISTING);

    type("field-title", "A title nobody should have to retype");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByText(
        "Somebody else saved this event at the same moment",
      ),
    ).toBeInTheDocument();
    expect(field("field-title")).toHaveValue(
      "A title nobody should have to retype",
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
