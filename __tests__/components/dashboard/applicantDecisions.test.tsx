/**
 * An application decision, once the applicant has been told it.
 *
 * Any status could be set from any other. One application went reviewed,
 * accepted, rejected, pending, each change notifying the applicant: they were
 * told "accepted", then sent an update, and ended on "pending". The menu even
 * offered "Mark as reviewed" on an accepted application.
 *
 * The server now refuses to move a decided application back to pending or
 * reviewed (409), and allows accepted and rejected to be swapped. The
 * applicants list offers only what the server allows, and asks before sending
 * a second decision.
 */

import {
  renderWithIntl,
  screen,
  waitFor,
  within,
} from "@/test-utils/renderWithIntl";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { SWRConfig } from "swr";
import ApplicationsPage from "@/app/(unlocalized)/dashboard/applications/page";
import {
  availableStatuses,
  reversesDecision,
} from "@/components/pages/dashboard/applications/applicationDecisions";
import { getReceivedApplications, updateApplicationStatus } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import type { ApplicationItem } from "@/types/api";

jest.mock("@/lib/api", () => ({
  getReceivedApplications: jest.fn(),
  updateApplicationStatus: jest.fn(),
}));

jest.mock("@/components/auth/AuthGuard", () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const showToast = jest.fn();
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const mockedList = getReceivedApplications as jest.MockedFunction<
  typeof getReceivedApplications
>;
const mockedUpdate = updateApplicationStatus as jest.MockedFunction<
  typeof updateApplicationStatus
>;

const application = (
  status: ApplicationItem["status"],
  over: Partial<ApplicationItem> = {},
): ApplicationItem => ({
  _id: "app-1",
  user_id: { _id: "user-1", full_name: "Omar Haddad" },
  job_id: {
    _id: "job-1",
    id: "job-1",
    role: "Shuttle Driver",
    company_name: "Northline Logistics",
  },
  status,
  full_name: "Omar Haddad",
  email: "omar@example.com",
  phone: "",
  applied_at: "2026-12-01T00:00:00.000Z",
  createdAt: "2026-12-01T00:00:00.000Z",
  ...over,
});

const listOf = (...applications: ApplicationItem[]) => ({
  applications,
  pagination: { currentPage: 1, totalPages: 1, totalItems: applications.length },
});

function renderPage(locale: "en" | "fr" = "en") {
  return renderWithIntl(
    // A fresh cache per test: SWR's default is module-level and shared.
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <ApplicationsPage />
    </SWRConfig>,
    { locale },
  );
}

/** Opens the row's menu and returns the labels it offers. */
async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole("button", { name: "Actions for Omar Haddad" }),
  );
  const menu = await screen.findByRole("menu");
  return {
    menu,
    labels: within(menu)
      .getAllByRole("menuitem")
      .map((item) => item.textContent),
  };
}

beforeEach(() => {
  mockedList.mockReset();
  mockedUpdate.mockReset();
  showToast.mockReset();
});

describe("the decision rule", () => {
  it("lets an undecided application move anywhere", () => {
    expect(availableStatuses("pending")).toEqual([
      "reviewed",
      "accepted",
      "rejected",
    ]);
    expect(availableStatuses("reviewed")).toEqual(["accepted", "rejected"]);
  });

  it("leaves a decided application only the other decision", () => {
    expect(availableStatuses("accepted")).toEqual(["rejected"]);
    expect(availableStatuses("rejected")).toEqual(["accepted"]);
  });

  it("asks first only when one decision is swapped for the other", () => {
    expect(reversesDecision("accepted", "rejected")).toBe(true);
    expect(reversesDecision("rejected", "accepted")).toBe(true);
    // A first decision is not a reversal.
    expect(reversesDecision("pending", "accepted")).toBe(false);
    expect(reversesDecision("reviewed", "rejected")).toBe(false);
    expect(reversesDecision("pending", "reviewed")).toBe(false);
  });
});

describe("the applicants menu", () => {
  it("offers every move on a pending application", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("pending")));
    renderPage();

    const { labels } = await openMenu(user);
    expect(labels).toEqual([
      "View candidate",
      "Mark as reviewed",
      "Accept",
      "Reject",
    ]);
  });

  it("does not offer reviewed once an application is accepted", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("accepted")));
    renderPage();

    // "Mark as reviewed" used to sit here, on an applicant who had been told
    // they were accepted. The one move left is named as a change.
    const { labels } = await openMenu(user);
    expect(labels).toEqual(["View candidate", "Change to rejected"]);
  });

  it("does not offer reviewed once an application is rejected", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("rejected")));
    renderPage();

    const { labels } = await openMenu(user);
    expect(labels).toEqual(["View candidate", "Change to accepted"]);
  });
});

describe("changing a status", () => {
  it("makes a first decision without asking", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("pending")));
    mockedUpdate.mockResolvedValue(application("accepted"));
    renderPage();

    const { menu } = await openMenu(user);
    await user.click(within(menu).getByText("Accept"));

    await waitFor(() =>
      expect(mockedUpdate).toHaveBeenCalledWith("app-1", "accepted"),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks before swapping accepted for rejected, and sends nothing until confirmed", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("accepted")));
    mockedUpdate.mockResolvedValue(application("rejected"));
    renderPage();

    const { menu } = await openMenu(user);
    await user.click(within(menu).getByText("Change to rejected"));

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", {
        name: "Change this decision to rejected?",
      }),
    ).toBeInTheDocument();
    // It says who, for which job, and what they were already told.
    expect(
      within(dialog).getByText("Omar Haddad, Shuttle Driver"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        /Omar Haddad has already been told this application was accepted/,
      ),
    ).toBeInTheDocument();
    expect(mockedUpdate).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole("button", { name: "Change to rejected" }),
    );
    await waitFor(() =>
      expect(mockedUpdate).toHaveBeenCalledWith("app-1", "rejected"),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("asks before swapping rejected for accepted too", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("rejected")));
    mockedUpdate.mockResolvedValue(application("accepted"));
    renderPage();

    const { menu } = await openMenu(user);
    await user.click(within(menu).getByText("Change to accepted"));

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        /has already been told this application was rejected/,
      ),
    ).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole("button", { name: "Change to accepted" }),
    );
    await waitFor(() =>
      expect(mockedUpdate).toHaveBeenCalledWith("app-1", "accepted"),
    );
  });

  it("changes nothing when the confirmation is cancelled", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("accepted")));
    renderPage();

    const { menu } = await openMenu(user);
    await user.click(within(menu).getByText("Change to rejected"));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("keeps the confirmation open while the swap is being saved", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("accepted")));
    // Sent, and not answered yet.
    mockedUpdate.mockReturnValue(new Promise(() => {}));
    renderPage();

    const { menu } = await openMenu(user);
    await user.click(within(menu).getByText("Change to rejected"));
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Change to rejected" }),
    );
    await within(dialog).findByRole("button", { name: "Working…" });

    // A click on the backdrop, the dimmed page behind the panel. It closed
    // the dialog mid-request, and the answer then closed whichever dialog
    // had been opened since.
    const backdrop = dialog.firstElementChild;
    expect(backdrop).not.toBeNull();
    await user.click(backdrop as Element);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Working…" }),
    ).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it("keeps it open and busy when another row's change is answered first", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(
      listOf(
        application("accepted"),
        application("pending", {
          _id: "app-2",
          full_name: "Rita Nkemelu",
          user_id: { _id: "user-2", full_name: "Rita Nkemelu" },
        }),
      ),
    );
    let answerOther: () => void = () => {};
    mockedUpdate
      .mockReturnValueOnce(
        new Promise((_resolve, reject) => {
          answerOther = () => reject(new Error("offline"));
        }),
      )
      .mockReturnValue(new Promise(() => {}));
    renderPage();

    await user.click(
      await screen.findByRole("button", { name: "Actions for Rita Nkemelu" }),
    );
    await user.click(
      within(await screen.findByRole("menu")).getByText("Mark as reviewed"),
    );
    const { menu } = await openMenu(user);
    await user.click(within(menu).getByText("Change to rejected"));
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Change to rejected" }),
    );

    answerOther();
    await waitFor(() => expect(showToast).toHaveBeenCalled());

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Working…" }),
    ).toBeDisabled();
  });

  it("passes on the server's refusal and reloads the list when the row was stale", async () => {
    const user = userEvent.setup();
    // This tab still shows "pending"; a teammate has accepted it since.
    mockedList.mockResolvedValueOnce(listOf(application("pending")));
    mockedList.mockResolvedValue(listOf(application("accepted")));
    mockedUpdate.mockRejectedValue(
      new ApiError(
        409,
        "A decided application cannot go back to pending or reviewed",
      ),
    );
    renderPage();

    const { menu } = await openMenu(user);
    await user.click(within(menu).getByText("Mark as reviewed"));

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith({
        type: "error",
        title: "Status not changed",
        description:
          "A decided application cannot go back to pending or reviewed",
      }),
    );
    // The row catches up, so the menu stops offering the refused move.
    expect(await screen.findByText("Accepted")).toBeInTheDocument();
    const { labels } = await openMenu(user);
    expect(labels).toEqual(["View candidate", "Change to rejected"]);
  });

  it("passes on the server's refusal and reloads the list when the change lost a race", async () => {
    const user = userEvent.setup();
    // Two people on the hiring team decide at the same moment. The other
    // one's save lands first, so this one is refused. The application was
    // not decided when this tab loaded it, and the sentence is a different
    // one: the toast must not say "already been decided" over it.
    mockedList.mockResolvedValueOnce(listOf(application("pending")));
    mockedList.mockResolvedValue(listOf(application("rejected")));
    mockedUpdate.mockRejectedValue(
      new ApiError(
        409,
        "This application changed while you were deciding. Please try again.",
      ),
    );
    renderPage();

    const { menu } = await openMenu(user);
    await user.click(within(menu).getByText("Accept"));

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith({
        type: "error",
        title: "Status not changed",
        description:
          "This application changed while you were deciding. Please try again.",
      }),
    );
    // The row shows what the teammate decided, and the menu offers the one
    // move left from there.
    expect(await screen.findByText("Rejected")).toBeInTheDocument();
    const { labels } = await openMenu(user);
    expect(labels).toEqual(["View candidate", "Change to accepted"]);
  });

  it("reports any other failure as a failed update", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("pending")));
    mockedUpdate.mockRejectedValue(new ApiError(500, "Something broke"));
    renderPage();

    const { menu } = await openMenu(user);
    await user.click(within(menu).getByText("Reject"));

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith({
        type: "error",
        title: "Update failed",
        description: "Something broke",
      }),
    );
  });
});

describe("the applicants list in French", () => {
  it("has French headings, menu and confirmation", async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(listOf(application("accepted")));
    renderPage("fr");

    expect(
      await screen.findByRole("button", { name: "Actions pour Omar Haddad" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Candidatures reçues" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Poste visé" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Acceptée")).toBeInTheDocument();
    expect(
      screen.queryByText(/Applicant|Applied For|Accepted|Search/),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Actions pour Omar Haddad" }),
    );
    await user.click(
      within(await screen.findByRole("menu")).getByText(
        "Changer pour « refusée »",
      ),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        /communiquée à Omar Haddad : candidature acceptée\./,
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Annuler" }),
    ).toBeInTheDocument();
  });
});
