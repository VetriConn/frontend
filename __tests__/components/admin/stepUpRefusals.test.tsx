/**
 * A refused step-up is said inside the dialog that asked for it.
 *
 * Suspending or reinstating a company, and every Admin Team action (invite,
 * change role, suspend, reinstate), re-checks the acting admin's password and
 * authenticator code. When the API refused, the company dialogs raised a
 * toast titled "Action failed" and the team dialogs raised one that guessed
 * "Check your password/2FA code and try again", whatever had gone wrong.
 *
 * That mattered more once an authenticator code became single use. A code
 * that has just signed the admin in, or just confirmed another action, is
 * refused with 403 and a sentence saying to wait for the next one. The admin
 * has to read that sentence and still have the dialog, with the reason they
 * typed, when the next code comes up. So the API's own words go in the
 * dialog, beside the fields, and the dialog stays open.
 *
 * The member dialogs already work this way and are covered by
 * memberStanding.test.tsx; the single-use case is added for them here.
 */

import {
  renderWithIntl as rtlRender,
  screen,
  waitFor,
  within,
} from "@/test-utils/renderWithIntl";
import { SWRConfig } from "swr";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import type { ReactElement } from "react";
import AdminTeam from "@/components/pages/admin/AdminTeam";
import CompanyDetail from "@/components/pages/admin/CompanyDetail";
import CompanyReviewQueue from "@/components/pages/admin/CompanyReviewQueue";
import UserManagement from "@/components/pages/admin/UserManagement";
import type { AdminMember } from "@/hooks/useAdminTeam";
import type { AdminUser } from "@/hooks/useAdminUsers";
import { MAX_REASON_LENGTH } from "@/lib/api/admin";
import type { Company } from "@/lib/api/companies";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const showToast = jest.fn();
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

// A super admin with two-step verification on, so every dialog asks for the
// code as well as the password.
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({
    userProfile: {
      id: "admin-0",
      role: "admin",
      is_super_admin: true,
      admin_role: "super_admin",
      two_factor_enabled: true,
    },
  }),
}));

let companies: Company[] = [];
jest.mock("@/hooks/useCompanies", () => ({
  ...jest.requireActual("@/hooks/useCompanies"),
  useAdminCompanies: () => ({
    companies,
    pagination: undefined,
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useAdminCompanyCounts: () => ({ counts: undefined, mutate: jest.fn() }),
}));

let team: AdminMember[] = [];
jest.mock("@/hooks/useAdminTeam", () => ({
  ...jest.requireActual("@/hooks/useAdminTeam"),
  useAdminTeam: () => ({
    members: team,
    invites: [],
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
}));

let users: AdminUser[] = [];
jest.mock("@/hooks/useAdminUsers", () => ({
  useAdminUsers: () => ({
    users,
    total: users.length,
    totalPages: 1,
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useAdminMemberCounts: () => ({ counts: undefined, mutate: jest.fn() }),
}));

/*
 * The real client module with fetch swapped out, so the API functions, the
 * standing helpers and ApiError are all the real ones. A GET is a screen
 * loading its record; anything else is the step-up protected action, and
 * `action` decides how the API answers it.
 */
const action = jest.fn();
jest.mock("@/lib/api/client", () => ({
  ...jest.requireActual("@/lib/api/client"),
  apiFetch: (url: string, init: RequestInit) =>
    init.method === "GET"
      ? Promise.resolve({ data: { ...loaded, owner: null } })
      : action(url, init),
  API_BASE_URL: "https://api.test",
}));
const { ApiError } = jest.requireActual<typeof import("@/lib/api/client")>(
  "@/lib/api/client",
);

const NORTHLINE: Company = {
  _id: "c1",
  name: "Northline Logistics",
  owner_id: "user-9",
  members: [],
  status: "approved",
};

/** The company the detail page loads. */
let loaded: Company = NORTHLINE;

const member = (over: Partial<AdminMember> = {}): AdminMember => ({
  id: "admin-1",
  full_name: "Morgan Lee",
  email: "morgan@example.com",
  role: "moderator",
  status: "active",
  two_factor_enabled: true,
  invitedAt: "2026-10-01T12:00:00.000Z",
  ...over,
});

const WRONG_PASSWORD = "Step-up authentication failed: incorrect password.";
// The API's sentence for a code that was already used, at sign-in or at an
// earlier step-up. Verbatim from the backend's TOTP_REPLAYED_MESSAGE.
const USED_CODE =
  "That code has already been used. Wait for your authenticator app to show a new one, then try again.";
const refused = (message: string) => new ApiError(403, message);

const render = (ui: ReactElement) =>
  rtlRender(<SWRConfig value={{ provider: () => new Map() }}>{ui}</SWRConfig>);

const lastBody = () => {
  const [, init] = action.mock.calls[action.mock.calls.length - 1] as [
    string,
    RequestInit,
  ];
  return JSON.parse(String(init.body)) as Record<string, unknown>;
};

type User = ReturnType<typeof userEvent.setup>;

/** Open a row's menu and pick an action; hand back the dialog it raises. */
const openFromRow = async (user: User, item: string) => {
  // "Row actions" on the company and member tables, "Actions for <name>" on
  // the team roster.
  await user.click(screen.getByRole("button", { name: /actions/i }));
  await user.click(screen.getByRole("menuitem", { name: item }));
  return within(screen.getByRole("dialog"));
};

const typeCredentials = async (
  user: User,
  dialog: ReturnType<typeof within>,
  code: string,
) => {
  await user.clear(dialog.getByLabelText("Your password"));
  await user.type(dialog.getByLabelText("Your password"), "correct horse");
  await user.clear(dialog.getByLabelText("Authentication code"));
  await user.type(dialog.getByLabelText("Authentication code"), code);
};

beforeEach(() => {
  action.mockReset();
  action.mockResolvedValue({ success: true, message: "ok", data: NORTHLINE });
  showToast.mockReset();
  companies = [NORTHLINE];
  loaded = NORTHLINE;
  team = [member()];
  users = [];
});

describe("suspending a company from the queue", () => {
  it("shows a wrong password inside the dialog and keeps it open", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(refused(WRONG_PASSWORD));
    render(<CompanyReviewQueue />);
    const dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Fake listings");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(WRONG_PASSWORD);
    expect(dialog.getByLabelText("Reason")).toHaveValue("Fake listings");
    // Not a toast in the corner in place of the message.
    expect(showToast).not.toHaveBeenCalled();
  });

  it("says a used code was used, and takes the next one", async () => {
    const user = userEvent.setup();
    action
      .mockRejectedValueOnce(refused(USED_CODE))
      .mockResolvedValue({ success: true, message: "ok", data: NORTHLINE });
    render(<CompanyReviewQueue />);
    const dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Fake listings");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent(USED_CODE);

    // The next code, with the reason and the password still in the dialog.
    await user.clear(dialog.getByLabelText("Authentication code"));
    await user.type(dialog.getByLabelText("Authentication code"), "654321");
    await user.click(dialog.getByRole("button", { name: "Suspend" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(lastBody()).toEqual({
      reason: "Fake listings",
      password: "correct horse",
      totp_code: "654321",
    });
    expect(showToast).toHaveBeenCalledWith({
      type: "success",
      title: "Company suspended",
    });
  });

  it("does not carry a refusal over to the next time the dialog is opened", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(refused(WRONG_PASSWORD));
    render(<CompanyReviewQueue />);
    let dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Fake listings");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend" }));
    await dialog.findByRole("alert");
    await user.click(dialog.getByRole("button", { name: "Cancel" }));

    dialog = await openFromRow(user, "Suspend");
    expect(dialog.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says something plain when the request never got an answer", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(new Error("Network error: Unable to connect"));
    render(<CompanyReviewQueue />);
    const dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Fake listings");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn't update the company. Check your connection and try again.",
    );
  });
});

describe("reinstating a company from its own page", () => {
  it("shows a used code inside the dialog and keeps it open", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(refused(USED_CODE));
    loaded = { ...NORTHLINE, status: "suspended" };
    render(<CompanyDetail companyId="c1" />);

    await user.click(await screen.findByRole("button", { name: "Reinstate" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText("Reason"), "Appeal upheld");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Reinstate" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(USED_CODE);
    expect(dialog.getByLabelText("Reason")).toHaveValue("Appeal upheld");
    expect(showToast).not.toHaveBeenCalled();
  });
});

describe("the Admin Team dialogs", () => {
  it("shows a used code in the suspend dialog, and takes the next one", async () => {
    const user = userEvent.setup();
    action
      .mockRejectedValueOnce(refused(USED_CODE))
      .mockResolvedValue({ success: true, message: "ok" });
    render(<AdminTeam />);
    const dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Left the organisation");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend Admin" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(USED_CODE);
    expect(dialog.getByLabelText("Reason")).toHaveValue("Left the organisation");
    expect(showToast).not.toHaveBeenCalled();

    await user.clear(dialog.getByLabelText("Authentication code"));
    await user.type(dialog.getByLabelText("Authentication code"), "654321");
    await user.click(dialog.getByRole("button", { name: "Suspend Admin" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(lastBody()).toMatchObject({ totp_code: "654321" });
  });

  it("shows the API's refusal in the reinstate dialog", async () => {
    const user = userEvent.setup();
    team = [member({ status: "suspended" })];
    action.mockRejectedValue(refused(WRONG_PASSWORD));
    render(<AdminTeam />);
    const dialog = await openFromRow(user, "Reinstate");

    await user.type(dialog.getByLabelText("Reason"), "Back from leave");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Reinstate" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(WRONG_PASSWORD);
    expect(showToast).not.toHaveBeenCalled();
  });

  it("shows the API's refusal in the change role dialog", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(refused(USED_CODE));
    render(<AdminTeam />);
    const dialog = await openFromRow(user, "Change role");

    await user.click(dialog.getByRole("button", { name: /reviewer/i }));
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Update role" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(USED_CODE);
    // Still open, with the role the admin picked.
    expect(dialog.getByRole("button", { name: "Update role" })).toBeEnabled();
    expect(showToast).not.toHaveBeenCalled();
  });

  it("shows the API's refusal in the invite dialog, with the form intact", async () => {
    const user = userEvent.setup();
    // Not a step-up failure at all: the old toast blamed the password.
    action.mockRejectedValue(
      new ApiError(409, "A user with this email already exists"),
    );
    render(<AdminTeam />);

    await user.click(screen.getByRole("button", { name: /invite admin/i }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText("Full name"), "Jordan Lee");
    await user.type(dialog.getByLabelText("Email"), "jordan@example.com");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Send Invite" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "A user with this email already exists",
    );
    expect(dialog.getByLabelText("Email")).toHaveValue("jordan@example.com");
    expect(showToast).not.toHaveBeenCalled();
  });

  it("says something plain when the request never got an answer", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(new Error("Network error: Unable to connect"));
    render(<AdminTeam />);
    const dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Left the organisation");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend Admin" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn't update the admin team. Check your connection and try again.",
    );
  });
});

describe("suspending a member", () => {
  it("says a used code was used, and takes the next one", async () => {
    const user = userEvent.setup();
    users = [
      {
        id: "user-1",
        full_name: "Jordan Tremblay",
        email: "jordan@example.com",
        registeredAt: "2026-11-01T12:00:00.000Z",
        applications: 2,
        status: "active",
      },
    ];
    action
      .mockRejectedValueOnce(refused(USED_CODE))
      .mockResolvedValue({ success: true, message: "ok" });
    render(<UserManagement />);
    const dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(USED_CODE);
    expect(dialog.getByLabelText("Reason")).toHaveValue("Posting scam listings");

    await user.clear(dialog.getByLabelText("Authentication code"));
    await user.type(dialog.getByLabelText("Authentication code"), "654321");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(lastBody()).toEqual({
      reason: "Posting scam listings",
      password: "correct horse",
      totp_code: "654321",
    });
  });
});

describe("a refusal, read back from the fields it is about", () => {
  /*
   * The alert is spoken once, when it appears. A screen reader user who then
   * tabs back to "Your password" was read an ordinary field: nothing said it
   * had been refused, and the reason could not be heard again without
   * hunting for the message. So while a refusal shows, both inputs are
   * marked invalid and described by it, as CustomDropdown ties its own
   * error to its trigger.
   */
  type Dialog = ReturnType<typeof within>;

  const credentialFields = (dialog: Dialog) => [
    dialog.getByLabelText("Your password"),
    dialog.getByLabelText("Authentication code"),
  ];

  const expectTiedToRefusal = async (dialog: Dialog, message: string) => {
    const alert = await dialog.findByRole("alert");
    expect(alert).toHaveTextContent(message);
    expect(alert.id).not.toBe("");

    for (const field of credentialFields(dialog)) {
      expect(field).toHaveAttribute("aria-invalid", "true");
      expect(field).toHaveAttribute("aria-describedby", alert.id);
      expect(field).toHaveAccessibleDescription(message);
    }
  };

  it("leaves both fields unmarked until something is refused", async () => {
    const user = userEvent.setup();
    render(<CompanyReviewQueue />);
    const dialog = await openFromRow(user, "Suspend");

    for (const field of credentialFields(dialog)) {
      expect(field).not.toHaveAttribute("aria-invalid");
      expect(field).not.toHaveAttribute("aria-describedby");
    }
  });

  it("ties both fields to it in the suspend dialog, and lets go when it clears", async () => {
    const user = userEvent.setup();
    action
      .mockRejectedValueOnce(refused(WRONG_PASSWORD))
      .mockReturnValue(new Promise(() => {}));
    render(<CompanyReviewQueue />);
    const dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Fake listings");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend" }));

    await expectTiedToRefusal(dialog, WRONG_PASSWORD);

    // The next attempt clears the message while it is in flight, and a
    // field that pointed at a message no longer on the page would be
    // described by nothing.
    await user.click(dialog.getByRole("button", { name: "Suspend" }));

    await waitFor(() =>
      expect(dialog.queryByRole("alert")).not.toBeInTheDocument(),
    );
    for (const field of credentialFields(dialog)) {
      expect(field).not.toHaveAttribute("aria-invalid");
      expect(field).not.toHaveAttribute("aria-describedby");
    }
  });

  it("ties both fields to it in the change role dialog", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(refused(USED_CODE));
    render(<AdminTeam />);
    const dialog = await openFromRow(user, "Change role");

    await user.click(dialog.getByRole("button", { name: /reviewer/i }));
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Update role" }));

    await expectTiedToRefusal(dialog, USED_CODE);
  });

  it("ties both fields to it in the invite dialog", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(refused(WRONG_PASSWORD));
    render(<AdminTeam />);

    await user.click(screen.getByRole("button", { name: /invite admin/i }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText("Full name"), "Jordan Lee");
    await user.type(dialog.getByLabelText("Email"), "jordan@example.com");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Send Invite" }));

    await expectTiedToRefusal(dialog, WRONG_PASSWORD);
  });
});

describe("a refusal that is not about the password or the code", () => {
  /*
   * The dialog shows whatever the API answered, and only a refused password
   * or code is the credentials' fault. An address that already has an
   * account (409), a body it will not take (400), a record that is gone
   * (404), a 403 about the record itself and a request that never arrived
   * are all said in the dialog too, and none of them may mark "Your
   * password" as invalid: the password was accepted, or was never looked at.
   */
  type Dialog = ReturnType<typeof within>;

  const expectCredentialsUnmarked = (dialog: Dialog) => {
    for (const field of [
      dialog.getByLabelText("Your password"),
      dialog.getByLabelText("Authentication code"),
    ]) {
      expect(field).not.toHaveAttribute("aria-invalid");
      expect(field).not.toHaveAttribute("aria-describedby");
    }
  };

  const expectSaidUnder = (
    dialog: Dialog,
    label: string,
    alert: HTMLElement,
  ) => {
    const field = dialog.getByLabelText(label);
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAttribute("aria-describedby", alert.id);
  };

  const fillInvite = async (user: User) => {
    await user.click(screen.getByRole("button", { name: /invite admin/i }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText("Full name"), "Jordan Lee");
    await user.type(dialog.getByLabelText("Email"), "jordan@example.com");
    await typeCredentials(user, dialog, "123456");
    return dialog;
  };

  it("says an address that already has an account under Email", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(
      new ApiError(409, "A user with this email already exists"),
    );
    render(<AdminTeam />);
    const dialog = await fillInvite(user);
    await user.click(dialog.getByRole("button", { name: "Send Invite" }));

    const alert = await dialog.findByRole("alert");
    expect(alert).toHaveTextContent("A user with this email already exists");
    expectSaidUnder(dialog, "Email", alert);
    expect(dialog.getByLabelText("Email")).toHaveFocus();
    expect(dialog.getByLabelText("Full name")).not.toHaveAttribute(
      "aria-invalid",
    );
    expectCredentialsUnmarked(dialog);
  });

  it("says a refused field under that field, in the field's own words", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(
      new ApiError(400, "Validation failed", [
        { field: "email", message: "Invalid email address" },
      ]),
    );
    render(<AdminTeam />);
    const dialog = await fillInvite(user);
    await user.click(dialog.getByRole("button", { name: "Send Invite" }));

    const alert = await dialog.findByRole("alert");
    expect(alert).toHaveTextContent("Invalid email address");
    expect(dialog.queryByText("Validation failed")).not.toBeInTheDocument();
    expect(dialog.getAllByRole("alert")).toHaveLength(1);
    expectSaidUnder(dialog, "Email", alert);
    expect(dialog.getByLabelText("Email")).toHaveFocus();
    expectCredentialsUnmarked(dialog);
  });

  it("says a refused reason under the reason", async () => {
    const user = userEvent.setup();
    const tooLong = "Too big: expected string to have <=500 characters";
    action.mockRejectedValue(
      new ApiError(400, "Validation failed", [
        { field: "reason", message: tooLong },
      ]),
    );
    render(<CompanyReviewQueue />);
    const dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Fake listings");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend" }));

    const alert = await dialog.findByRole("alert");
    expect(alert).toHaveTextContent(tooLong);
    expect(dialog.queryByText("Validation failed")).not.toBeInTheDocument();
    expect(dialog.getAllByRole("alert")).toHaveLength(1);
    expectSaidUnder(dialog, "Reason", alert);
    expectCredentialsUnmarked(dialog);
  });

  it("stops the reason where the API stops it", async () => {
    const user = userEvent.setup();
    render(<CompanyReviewQueue />);
    const dialog = await openFromRow(user, "Suspend");

    // The bound is the API's, 500 characters, under one name on this side.
    expect(MAX_REASON_LENGTH).toBe(500);
    expect(dialog.getByLabelText("Reason")).toHaveAttribute(
      "maxlength",
      String(MAX_REASON_LENGTH),
    );
  });

  it("leaves the credentials alone for a 403 that is not about them", async () => {
    const user = userEvent.setup();
    // Answered after the password and the code were accepted, with the same
    // status a wrong password gets.
    action.mockRejectedValue(
      new ApiError(403, "You cannot suspend a company you own"),
    );
    render(<CompanyReviewQueue />);
    const dialog = await openFromRow(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Fake listings");
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "You cannot suspend a company you own",
    );
    expectCredentialsUnmarked(dialog);
  });

  it("says a refusal about the record above the credentials, and leaves them alone", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(new ApiError(404, "Admin user not found"));
    render(<AdminTeam />);
    const dialog = await openFromRow(user, "Change role");

    await user.click(dialog.getByRole("button", { name: /reviewer/i }));
    await typeCredentials(user, dialog, "123456");
    await user.click(dialog.getByRole("button", { name: "Update role" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Admin user not found",
    );
    expectCredentialsUnmarked(dialog);
  });

  it("leaves the credentials alone when the request never got an answer", async () => {
    const user = userEvent.setup();
    action.mockRejectedValue(new Error("Network error: Unable to connect"));
    render(<AdminTeam />);
    const dialog = await fillInvite(user);
    await user.click(dialog.getByRole("button", { name: "Send Invite" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn't update the admin team. Check your connection and try again.",
    );
    expectCredentialsUnmarked(dialog);
  });
});
