/**
 * Suspending and reinstating a member, from the users table.
 *
 * Both routes re-check the acting admin's own password, as suspending a
 * company or an admin always has. For a long time the member routes did not,
 * and this screen sent a reason and nothing else: a console session left
 * open could lock members out with no re-authentication. So the dialog has
 * to ask for the password, the request has to carry it, and a wrong one has
 * to be said in the dialog, beside the field, with the dialog still open.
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
import AdminUserDetail from "@/components/pages/admin/AdminUserDetail";
import UserManagement from "@/components/pages/admin/UserManagement";
import type { AdminUser } from "@/hooks/useAdminUsers";
import type { AdminMember } from "@/lib/api/admin";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const showToast = jest.fn();
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

let actingAdmin: Record<string, unknown> = {};
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: actingAdmin }),
}));

let users: AdminUser[] = [];
const mutateList = jest.fn();
let detail: AdminMember | null = null;
const mutateDetail = jest.fn();
jest.mock("@/hooks/useAdminUsers", () => ({
  useAdminUsers: () => ({
    users,
    total: users.length,
    totalPages: 1,
    isLoading: false,
    isError: false,
    mutate: mutateList,
  }),
  useAdminMemberCounts: () => ({ counts: undefined, mutate: jest.fn() }),
  useAdminMemberDetail: () => ({
    member: detail,
    isLoading: false,
    mutate: mutateDetail,
  }),
}));

/*
 * The real client module with fetch swapped out, so what is asserted is the
 * request that would leave the browser: the URL, and the body with the
 * password in it. ApiError stays the real class, which is what the screen
 * checks a refusal against.
 */
const apiFetch = jest.fn();
jest.mock("@/lib/api/client", () => ({
  ...jest.requireActual("@/lib/api/client"),
  apiFetch: (...args: unknown[]) => apiFetch(...args),
  API_BASE_URL: "https://api.test",
}));
const { ApiError } = jest.requireActual<typeof import("@/lib/api/client")>(
  "@/lib/api/client",
);

const render = () =>
  rtlRender(
    <SWRConfig value={{ provider: () => new Map() }}>
      <UserManagement />
    </SWRConfig>,
  );

const member = (over: Partial<AdminUser> = {}): AdminUser => ({
  id: "user-1",
  full_name: "Jordan Tremblay",
  email: "jordan@example.com",
  registeredAt: "2026-11-01T12:00:00.000Z",
  applications: 2,
  status: "active",
  ...over,
});

const WRONG_PASSWORD = "Step-up authentication failed: incorrect password.";

const lastRequest = () => {
  const [url, init] = apiFetch.mock.calls[apiFetch.mock.calls.length - 1] as [
    string,
    RequestInit,
  ];
  return { url, method: init.method, body: JSON.parse(String(init.body)) };
};

const openDialog = async (
  user: ReturnType<typeof userEvent.setup>,
  action: "Suspend" | "Reinstate",
) => {
  await user.click(screen.getByRole("button", { name: /row actions/i }));
  await user.click(screen.getByRole("menuitem", { name: action }));
  return within(screen.getByRole("dialog"));
};

beforeEach(() => {
  apiFetch.mockReset();
  apiFetch.mockResolvedValue({ success: true, message: "ok" });
  showToast.mockReset();
  mutateList.mockReset();
  mutateDetail.mockReset();
  users = [member()];
  detail = null;
  actingAdmin = { role: "admin", admin_role: "moderator" };
});

describe("suspending a member", () => {
  it("asks for the admin's password, and will not go ahead without it", async () => {
    const user = userEvent.setup();
    render();
    const dialog = await openDialog(user, "Suspend");

    // Whose name is on it: this was raised from one row of a table.
    expect(dialog.getByText(/Jordan Tremblay will not be able to sign in/)).toBeInTheDocument();
    const confirm = dialog.getByRole("button", { name: "Suspend User" });
    expect(confirm).toBeDisabled();

    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    // A reason alone was all the old dialog wanted.
    expect(confirm).toBeDisabled();

    await user.type(dialog.getByLabelText("Your password"), "correct horse");
    expect(confirm).toBeEnabled();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("sends the password with the reason", async () => {
    const user = userEvent.setup();
    render();
    const dialog = await openDialog(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    await user.type(dialog.getByLabelText("Your password"), "correct horse");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));
    expect(lastRequest()).toEqual({
      url: "https://api.test/api/v1/admin/members/user-1/suspend",
      method: "POST",
      body: { reason: "Posting scam listings", password: "correct horse" },
    });
    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        expect.objectContaining({ type: "success", title: "User suspended" }),
      ),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sends the authentication code as well when the admin has 2FA", async () => {
    const user = userEvent.setup();
    actingAdmin = { role: "admin", admin_role: "moderator", two_factor_enabled: true };
    render();
    const dialog = await openDialog(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    await user.type(dialog.getByLabelText("Your password"), "correct horse");
    await user.type(dialog.getByLabelText("Authentication code"), "123456");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));
    expect(lastRequest().body).toEqual({
      reason: "Posting scam listings",
      password: "correct horse",
      totp_code: "123456",
    });
  });

  it("shows the API's refusal inside the dialog and keeps it open", async () => {
    const user = userEvent.setup();
    apiFetch.mockRejectedValue(new ApiError(403, WRONG_PASSWORD));
    render();
    const dialog = await openDialog(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    await user.type(dialog.getByLabelText("Your password"), "wrong");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));

    const alert = await dialog.findByRole("alert");
    expect(alert).toHaveTextContent(WRONG_PASSWORD);
    // Still open, with the reason the admin typed still in it.
    expect(dialog.getByLabelText("Reason")).toHaveValue("Posting scam listings");
    // Not a success, and not a toast in the corner in place of the message.
    expect(showToast).not.toHaveBeenCalled();
    expect(mutateList).not.toHaveBeenCalled();
  });

  it("clears the refusal when the admin tries again, and closes on success", async () => {
    const user = userEvent.setup();
    apiFetch
      .mockRejectedValueOnce(new ApiError(403, WRONG_PASSWORD))
      .mockResolvedValue({ success: true, message: "ok" });
    render();
    const dialog = await openDialog(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    await user.type(dialog.getByLabelText("Your password"), "wrong");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));
    await dialog.findByRole("alert");

    await user.clear(dialog.getByLabelText("Your password"));
    await user.type(dialog.getByLabelText("Your password"), "correct horse");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(lastRequest().body.password).toBe("correct horse");
  });

  it("does not carry a refusal over to the next time the dialog is opened", async () => {
    const user = userEvent.setup();
    apiFetch.mockRejectedValue(new ApiError(403, WRONG_PASSWORD));
    render();
    let dialog = await openDialog(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    await user.type(dialog.getByLabelText("Your password"), "wrong");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));
    await dialog.findByRole("alert");
    await user.click(dialog.getByRole("button", { name: "Cancel" }));

    dialog = await openDialog(user, "Suspend");
    expect(dialog.queryByRole("alert")).not.toBeInTheDocument();
    expect(dialog.getByLabelText("Your password")).toHaveValue("");
  });

  it("says something plain when the request never got an answer", async () => {
    const user = userEvent.setup();
    apiFetch.mockRejectedValue(new Error("Network error: Unable to connect"));
    render();
    const dialog = await openDialog(user, "Suspend");

    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    await user.type(dialog.getByLabelText("Your password"), "correct horse");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn't update the user. Check your connection and try again.",
    );
  });
});

describe("reinstating a member", () => {
  beforeEach(() => {
    users = [member({ status: "suspended" })];
  });

  it("is step-up protected too, and still records why", async () => {
    const user = userEvent.setup();
    render();
    const dialog = await openDialog(user, "Reinstate");

    const confirm = dialog.getByRole("button", { name: "Reinstate User" });
    await user.type(dialog.getByLabelText("Your password"), "correct horse");
    // The reversal has to be accounted for exactly as the suspension was.
    expect(confirm).toBeDisabled();
    await user.type(dialog.getByLabelText("Reason"), "Suspended by mistake");
    await user.click(confirm);

    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));
    expect(lastRequest()).toEqual({
      url: "https://api.test/api/v1/admin/members/user-1/reinstate",
      method: "POST",
      body: { reason: "Suspended by mistake", password: "correct horse" },
    });
    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        expect.objectContaining({ type: "success", title: "User reinstated" }),
      ),
    );
  });

  it("shows a wrong password inside the dialog", async () => {
    const user = userEvent.setup();
    apiFetch.mockRejectedValue(new ApiError(403, WRONG_PASSWORD));
    render();
    const dialog = await openDialog(user, "Reinstate");

    await user.type(dialog.getByLabelText("Reason"), "Suspended by mistake");
    await user.type(dialog.getByLabelText("Your password"), "wrong");
    await user.click(dialog.getByRole("button", { name: "Reinstate User" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(WRONG_PASSWORD);
    expect(showToast).not.toHaveBeenCalled();
  });
});

/**
 * The same record has a second way in: the button on its own detail page.
 * It raises the same prompt and makes the same request, because an admin who
 * suspends a member from the table and one who does it from the page are
 * doing one thing.
 */
describe("the member detail page", () => {
  const renderDetail = () =>
    rtlRender(
      <SWRConfig value={{ provider: () => new Map() }}>
        <AdminUserDetail userId="user-1" />
      </SWRConfig>,
    );

  beforeEach(() => {
    detail = {
      _id: "user-1",
      full_name: "Jordan Tremblay",
      email: "jordan@example.com",
      role: "job_seeker",
      status: "active",
    };
  });

  it("asks for the password and sends it, exactly as the table does", async () => {
    const user = userEvent.setup();
    renderDetail();

    await user.click(screen.getByRole("button", { name: "Suspend User" }));
    const dialog = within(screen.getByRole("dialog"));
    const confirm = dialog.getByRole("button", { name: "Suspend User" });
    expect(confirm).toBeDisabled();

    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    await user.type(dialog.getByLabelText("Your password"), "correct horse");
    await user.click(confirm);

    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));
    expect(lastRequest()).toEqual({
      url: "https://api.test/api/v1/admin/members/user-1/suspend",
      method: "POST",
      body: { reason: "Posting scam listings", password: "correct horse" },
    });
    // The page refetches its own record, which carries the moderation row
    // the suspension has just written.
    await waitFor(() => expect(mutateDetail).toHaveBeenCalled());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows a wrong password inside the dialog and changes nothing", async () => {
    const user = userEvent.setup();
    apiFetch.mockRejectedValue(new ApiError(403, WRONG_PASSWORD));
    renderDetail();

    await user.click(screen.getByRole("button", { name: "Suspend User" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText("Reason"), "Posting scam listings");
    await user.type(dialog.getByLabelText("Your password"), "wrong");
    await user.click(dialog.getByRole("button", { name: "Suspend User" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(WRONG_PASSWORD);
    expect(mutateDetail).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  });
});
