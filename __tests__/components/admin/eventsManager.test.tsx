/**
 * The events table and its one-click actions.
 *
 * What is tested here is the overlapping edit. Publish, cancel and reinstate
 * are single clicks on a row that may have been loaded minutes ago, so each
 * one has to tell the API which version of the event it is acting on. Until
 * it did, two admins acting on one event both got a 200 and the first one's
 * change was gone, while this screen carried a 409 branch that nothing could
 * reach.
 *
 * The other half is what the screen does with the answer: a save hands back
 * the new version and the row has to take it at once, and a refusal has to
 * end with a refreshed table rather than a row that will be refused again.
 * That holds for every copy of the row: the one in the Cancel event dialog,
 * which stays open across a refusal, and the ones cached behind the other
 * tabs.
 */

import {
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { renderWithIntl as rtlRender } from "@/test-utils/renderWithIntl";
import { SWRConfig } from "swr";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import EventsManager from "@/components/pages/admin/EventsManager";
import { ApiError } from "@/lib/api/client";
import type { EventRecord } from "@/types/event";

const adminListEvents = jest.fn();
const adminUpdateEvent = jest.fn();
const adminDeleteEvent = jest.fn();

jest.mock("@/lib/api/events", () => ({
  adminListEvents: (...args: unknown[]) => adminListEvents(...args),
  adminUpdateEvent: (...args: unknown[]) => adminUpdateEvent(...args),
  adminDeleteEvent: (...args: unknown[]) => adminDeleteEvent(...args),
  adminCreateEvent: jest.fn(),
  adminGetEvent: jest.fn(),
}));

const showToast = jest.fn();
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

/**
 * A fresh SWR cache per test, or the first response is handed to them all.
 * `dedupingInterval` is 0 unless a test is about the app's own window.
 */
const render = (dedupingInterval = 0) =>
  rtlRender(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval,
        revalidateOnFocus: false,
      }}
    >
      <EventsManager />
    </SWRConfig>,
  );

const event = (over: Partial<EventRecord> = {}): EventRecord => ({
  _id: "evt_1",
  title: "Veterans career fair",
  description: "<p>Forty employers.</p>",
  category: "career-fair",
  format: "in_person",
  status: "draft",
  starts_at: "2027-07-15T22:00:00.000Z",
  ends_at: "2027-07-16T01:00:00.000Z",
  timezone: "America/Toronto",
  organizer_name: "Royal Canadian Legion",
  city: "Ottawa",
  state_province: "ON",
  // Not 0, so sending a falsy default would not pass for sending the version.
  __v: 2,
  ...over,
});

const list = (...events: EventRecord[]) => ({ events, pagination: undefined });

const CONFLICT = new ApiError(
  409,
  "This event changed since you loaded it. Review the latest version.",
);

const openRowMenu = async (user: ReturnType<typeof userEvent.setup>) => {
  await screen.findByText("Veterans career fair");
  await user.click(screen.getByRole("button", { name: /row actions/i }));
};

beforeEach(() => {
  adminListEvents.mockReset();
  adminUpdateEvent.mockReset();
  adminDeleteEvent.mockReset();
  showToast.mockReset();
  adminListEvents.mockResolvedValue(list(event()));
});

describe("EventsManager one-click actions", () => {
  it("publishes a draft against the version the row was loaded with", async () => {
    const user = userEvent.setup();
    adminUpdateEvent.mockResolvedValue(event({ status: "published", __v: 3 }));
    render();

    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Publish" }));

    await waitFor(() =>
      expect(adminUpdateEvent).toHaveBeenCalledWith(
        "evt_1",
        { status: "published" },
        2,
      ),
    );
    expect(showToast).toHaveBeenCalledWith(
      expect.objectContaining({ type: "success", title: "Event published" }),
    );
  });

  it("cancels with the reason and the version in one request", async () => {
    const user = userEvent.setup();
    adminListEvents.mockResolvedValue(list(event({ status: "published" })));
    adminUpdateEvent.mockResolvedValue(event({ status: "cancelled", __v: 3 }));
    render();

    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Cancel event" }));
    await user.type(screen.getByRole("textbox"), "Venue flooded");
    await user.click(
      screen.getByRole("button", { name: /cancel event/i, hidden: false }),
    );

    await waitFor(() =>
      expect(adminUpdateEvent).toHaveBeenCalledWith(
        "evt_1",
        { status: "cancelled", cancellation_reason: "Venue flooded" },
        2,
      ),
    );
  });

  it("reinstates a cancelled event against its loaded version", async () => {
    const user = userEvent.setup();
    adminListEvents.mockResolvedValue(
      list(event({ status: "cancelled", cancellation_reason: "Venue flooded", __v: 7 })),
    );
    adminUpdateEvent.mockResolvedValue(event({ status: "published", __v: 8 }));
    render();

    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Reinstate" }));

    await waitFor(() =>
      expect(adminUpdateEvent).toHaveBeenCalledWith(
        "evt_1",
        { status: "published" },
        7,
      ),
    );
  });

  it("gives the row the saved version at once, so a second action is not refused as a conflict with itself", async () => {
    const user = userEvent.setup();
    adminUpdateEvent
      .mockResolvedValueOnce(event({ status: "published", __v: 3 }))
      .mockResolvedValueOnce(event({ status: "cancelled", __v: 4 }));
    // The list request that follows the save never comes back. The row has
    // to be right without it: the save's own answer is enough.
    adminListEvents
      .mockResolvedValueOnce(list(event()))
      .mockReturnValue(new Promise(() => {}));
    render();

    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Publish" }));
    await screen.findByText("published");

    await user.click(screen.getByRole("button", { name: /row actions/i }));
    await user.click(screen.getByRole("menuitem", { name: "Cancel event" }));
    await user.type(screen.getByRole("textbox"), "Venue flooded");
    await user.click(screen.getByRole("button", { name: /cancel event/i }));

    await waitFor(() => expect(adminUpdateEvent).toHaveBeenCalledTimes(2));
    // 3, the version the publish returned. Not 2, the one it used up.
    expect(adminUpdateEvent.mock.calls[1][2]).toBe(3);
  });

  it("says somebody else changed the event, and reloads the table, on a 409", async () => {
    const user = userEvent.setup();
    adminUpdateEvent.mockRejectedValue(CONFLICT);
    adminListEvents
      .mockResolvedValueOnce(list(event()))
      // What the other admin left behind: already published, one save on.
      .mockResolvedValue(list(event({ status: "published", __v: 3 })));
    render();

    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Publish" }));

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          title: "Somebody else changed this event",
        }),
      ),
    );
    // The row now shows their change, and nothing claimed ours went through.
    expect(await screen.findByText("published")).toBeInTheDocument();
    expect(adminListEvents).toHaveBeenCalledTimes(2);
    expect(showToast).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: "success" }),
    );
  });

  it("retries a refused action against the reloaded version", async () => {
    const user = userEvent.setup();
    adminUpdateEvent
      .mockRejectedValueOnce(CONFLICT)
      .mockResolvedValueOnce(event({ status: "published", __v: 4 }));
    adminListEvents
      .mockResolvedValueOnce(list(event()))
      // Still a draft, but saved once more by somebody else.
      .mockResolvedValue(list(event({ title: "Veterans career fair 2027", __v: 3 })));
    render();

    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Publish" }));
    await screen.findByText("Veterans career fair 2027");

    await user.click(screen.getByRole("button", { name: /row actions/i }));
    await user.click(screen.getByRole("menuitem", { name: "Publish" }));

    await waitFor(() => expect(adminUpdateEvent).toHaveBeenCalledTimes(2));
    expect(adminUpdateEvent.mock.calls[0][2]).toBe(2);
    expect(adminUpdateEvent.mock.calls[1][2]).toBe(3);
  });
});

describe("EventsManager, Cancel event after a refusal", () => {
  /*
   * Cancel event is the one row action with a dialog, and the dialog holds
   * the reason the admin typed. A 409 leaves it open and the toast says "Try
   * again", so trying again from the dialog has to work: it moves on to the
   * reloaded copy of the event. While it kept the copy it was opened with,
   * every further confirm quoted the same used-up version and was refused
   * for ever.
   */
  const openCancelDialog = async (user: ReturnType<typeof userEvent.setup>) => {
    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Cancel event" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByRole("textbox"), "Venue flooded");
    return dialog;
  };

  it("retries from the open dialog against the reloaded version, with the reason kept", async () => {
    const user = userEvent.setup();
    adminUpdateEvent
      .mockRejectedValueOnce(CONFLICT)
      .mockResolvedValueOnce(event({ status: "cancelled", __v: 4 }));
    adminListEvents
      .mockResolvedValueOnce(list(event({ status: "published" })))
      // Still published, but saved once more by somebody else.
      .mockResolvedValue(
        list(
          event({
            status: "published",
            title: "Veterans career fair 2027",
            __v: 3,
          }),
        ),
      );
    render();

    const dialog = await openCancelDialog(user);
    await user.click(dialog.getByRole("button", { name: "Cancel Event" }));

    // Refused. The dialog is still there, now about the reloaded event, and
    // the reason has not been thrown away.
    await dialog.findByText("Veterans career fair 2027");
    expect(dialog.getByRole("textbox")).toHaveValue("Venue flooded");

    await user.click(dialog.getByRole("button", { name: "Cancel Event" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(adminUpdateEvent.mock.calls.map((call) => call[2])).toEqual([2, 3]);
    expect(adminUpdateEvent.mock.calls[1][1]).toEqual({
      status: "cancelled",
      cancellation_reason: "Venue flooded",
    });
  });

  it("closes the dialog when the reload shows there is nothing left to cancel", async () => {
    const user = userEvent.setup();
    adminUpdateEvent.mockRejectedValue(CONFLICT);
    adminListEvents
      .mockResolvedValueOnce(list(event({ status: "published" })))
      // The other admin cancelled it first.
      .mockResolvedValue(
        list(
          event({
            status: "cancelled",
            cancellation_reason: "Speaker unwell",
            __v: 3,
          }),
        ),
      );
    render();

    const dialog = await openCancelDialog(user);
    await user.click(dialog.getByRole("button", { name: "Cancel Event" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(await screen.findByText("cancelled")).toBeInTheDocument();
    expect(adminUpdateEvent).toHaveBeenCalledTimes(1);
  });

  it.each(["Cancel event", "Delete"])(
    "leaves a %s dialog about another event alone",
    async (action) => {
      const user = userEvent.setup();
      const gala = event({
        _id: "evt_2",
        title: "Winter gala",
        status: "published",
        __v: 7,
      });
      let refuse: (reason: ApiError) => void = () => {};
      adminUpdateEvent
        .mockReturnValueOnce(
          new Promise((_resolve, reject) => {
            refuse = reject;
          }),
        )
        .mockResolvedValue({ ...gala, status: "cancelled", __v: 8 });
      adminListEvents
        .mockResolvedValueOnce(list(event(), gala))
        // The other admin published the first one in the meantime.
        .mockResolvedValue(list(event({ status: "published", __v: 3 }), gala));
      render();

      await screen.findByText("Winter gala");
      const menus = screen.getAllByRole("button", { name: /row actions/i });
      await user.click(menus[0]);
      await user.click(screen.getByRole("menuitem", { name: "Publish" }));
      await user.click(menus[1]);
      await user.click(screen.getByRole("menuitem", { name: action }));
      const dialog = within(screen.getByRole("dialog"));
      if (action === "Cancel event") {
        await user.type(dialog.getByRole("textbox"), "Speaker withdrew");
      }

      refuse(CONFLICT);
      await waitFor(() => expect(screen.getAllByText("published")).toHaveLength(2));

      expect(dialog.getByText(/Winter gala/)).toBeInTheDocument();
      if (action !== "Cancel event") return;
      await user.click(dialog.getByRole("button", { name: "Cancel Event" }));
      await waitFor(() =>
        expect(adminUpdateEvent).toHaveBeenLastCalledWith(
          "evt_2",
          { status: "cancelled", cancellation_reason: "Speaker withdrew" },
          7,
        ),
      );
    },
  );
});

describe("EventsManager, the same event behind another tab", () => {
  /*
   * An event sits in "All" and in the tab for its status, and each tab is
   * cached under its own key. With the app's own SWR settings (a 15 second
   * dedupe window, no refetch on focus; components/providers/SWRProvider.tsx)
   * going back to a tab inside the window fetches nothing. So a save made on
   * one tab has to reach the copies behind the others, or the row there
   * still offers the action just taken and quotes the version it used up.
   */
  it("gives the other tab the saved row, and fetches that tab again", async () => {
    const user = userEvent.setup();
    const allRequests = () =>
      adminListEvents.mock.calls.filter(([status]) => status === undefined)
        .length;
    // "All" answers once. Its second request never comes back, so what the
    // tab shows afterwards is what the save itself put there.
    adminListEvents.mockImplementation((status?: string) =>
      status === undefined && allRequests() > 1
        ? new Promise(() => {})
        : Promise.resolve(list(event())),
    );
    adminUpdateEvent.mockResolvedValue(event({ status: "published", __v: 3 }));
    render(15_000);

    await screen.findByText("Veterans career fair");
    expect(allRequests()).toBe(1);

    await user.click(screen.getByRole("tab", { name: "Draft" }));
    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Publish" }));
    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        expect.objectContaining({ type: "success", title: "Event published" }),
      ),
    );

    await user.click(screen.getByRole("tab", { name: "All" }));

    // Asked for again, although the first answer is seconds old.
    await waitFor(() => expect(allRequests()).toBe(2));
    // And the row is the saved one at once: published, with no Publish left
    // to press against a version that is gone.
    expect(screen.getByText("published")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /row actions/i }));
    expect(
      screen.queryByRole("menuitem", { name: "Publish" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Cancel event" }),
    ).toBeInTheDocument();
    expect(adminUpdateEvent).toHaveBeenCalledTimes(1);
  });

  it("fetches the other tab again after a refusal too", async () => {
    const user = userEvent.setup();
    adminUpdateEvent.mockRejectedValue(CONFLICT);
    const allRequests = () =>
      adminListEvents.mock.calls.filter(([status]) => status === undefined)
        .length;
    render(15_000);

    await screen.findByText("Veterans career fair");
    await user.click(screen.getByRole("tab", { name: "Draft" }));
    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Publish" }));
    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          title: "Somebody else changed this event",
        }),
      ),
    );
    expect(allRequests()).toBe(1);

    await user.click(screen.getByRole("tab", { name: "All" }));

    await waitFor(() => expect(allRequests()).toBe(2));
  });

  it("fetches the tab the refused row is on again, when the admin has moved off it", async () => {
    const user = userEvent.setup();
    let refuse: (reason: ApiError) => void = () => {};
    adminUpdateEvent.mockReturnValue(
      new Promise((_resolve, reject) => {
        refuse = reject;
      }),
    );
    const requests = (tab?: string) =>
      adminListEvents.mock.calls.filter(([status]) => status === tab).length;
    render(15_000);

    await screen.findByText("Veterans career fair");
    await user.click(screen.getByRole("tab", { name: "Draft" }));
    await openRowMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Publish" }));
    await user.click(screen.getByRole("tab", { name: "All" }));
    refuse(CONFLICT);
    await waitFor(() => expect(requests()).toBe(2));

    await user.click(screen.getByRole("tab", { name: "Draft" }));

    await waitFor(() => expect(requests("draft")).toBe(2));
    expect(requests()).toBe(2);
  });
});

describe("EventsManager table", () => {
  it("holds a long title to two lines and keeps the whole of it in the title attribute", async () => {
    // The schema allows 200 characters, and somebody will paste the
    // description into the title field.
    const long = "Veterans and retirees career fair ".repeat(6).trim();
    adminListEvents.mockResolvedValue(list(event({ title: long })));
    render();

    const title = await screen.findByText(long);
    expect(title).toHaveAttribute("title", long);
    expect(title).toHaveClass("line-clamp-2", "max-w-md");
    // A title with no spaces in it never wraps without this, and is cut off
    // mid-line where the clamp cannot put an ellipsis. break-word and not
    // anywhere: anywhere lets the table squeeze the column to a few
    // characters a line (see AdminClampedTitle).
    expect(title).toHaveClass("wrap-break-word");
    expect(title.className).not.toContain("anywhere");
  });
});
