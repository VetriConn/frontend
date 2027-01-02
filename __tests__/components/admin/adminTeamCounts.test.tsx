/**
 * The Admin Team stat tiles, when the roster is not known.
 *
 * The four tiles are counted from the roster. While it loads, and when the
 * request fails, the hook hands back empty lists, and counting those gave
 * "Total Admins 0, Active 0, Pending Invites 0, 2FA Off 0": four facts about
 * a team nobody had been shown. Every other console screen shows a dash for
 * a count it does not have, and this one now does too.
 */

import { renderWithIntl as render, screen, within } from "@/test-utils/renderWithIntl";
import "@testing-library/jest-dom";
import AdminTeam from "@/components/pages/admin/AdminTeam";
import type { AdminInvite, AdminMember } from "@/hooks/useAdminTeam";

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({
    userProfile: { role: "admin", is_super_admin: true, admin_role: "super_admin" },
  }),
}));

let team: {
  members: AdminMember[];
  invites: AdminInvite[];
  isLoading: boolean;
  isError: boolean;
};
jest.mock("@/hooks/useAdminTeam", () => ({
  ...jest.requireActual("@/hooks/useAdminTeam"),
  useAdminTeam: () => ({ ...team, mutate: jest.fn() }),
}));

const member = (over: Partial<AdminMember> = {}): AdminMember => ({
  id: "admin-1",
  full_name: "Morgan Lee",
  email: "morgan@example.com",
  role: "super_admin",
  status: "active",
  two_factor_enabled: true,
  invitedAt: "2026-10-01T12:00:00.000Z",
  ...over,
});

const invite = (over: Partial<AdminInvite> = {}): AdminInvite => ({
  id: "invite-1",
  email: "new@example.com",
  role: "reviewer",
  status: "pending",
  invitedBy: { id: "admin-1", name: "Morgan Lee" },
  invitedAt: "2026-12-20T12:00:00.000Z",
  expiresAt: "2027-01-03T12:00:00.000Z",
  ...over,
});

const TILES = ["Total Admins", "Active", "Pending Invites", "2FA Off"];

/** The tile whose label is `label`, as the element holding label and value. */
const tile = (label: string) => {
  // "Active" is also a status pill in the roster; the tile's label is a <p>.
  const heading = screen
    .getAllByText(label)
    .find((node) => node.tagName === "P" && node.nextElementSibling);
  const box = heading?.parentElement;
  if (!box) throw new Error(`no tile for ${label}`);
  return within(box);
};

describe("AdminTeam stat tiles", () => {
  it("counts the roster once it has arrived", () => {
    team = {
      members: [
        member(),
        member({ id: "admin-2", role: "moderator", two_factor_enabled: false }),
        member({ id: "admin-3", role: "reviewer", status: "suspended" }),
      ],
      invites: [invite()],
      isLoading: false,
      isError: false,
    };
    render(<AdminTeam />);

    expect(tile("Total Admins").getByText("3")).toBeInTheDocument();
    expect(tile("Active").getByText("2")).toBeInTheDocument();
    expect(tile("Pending Invites").getByText("1")).toBeInTheDocument();
    expect(tile("2FA Off").getByText("1")).toBeInTheDocument();
  });

  it("shows a dash on every tile while the roster loads", () => {
    team = { members: [], invites: [], isLoading: true, isError: false };
    render(<AdminTeam />);

    for (const label of TILES) {
      expect(tile(label).getByText("-")).toBeInTheDocument();
      expect(tile(label).queryByText("0")).not.toBeInTheDocument();
    }
  });

  it("shows a dash, never 0, when the roster could not be loaded", () => {
    team = { members: [], invites: [], isLoading: false, isError: true };
    render(<AdminTeam />);

    for (const label of TILES) {
      expect(tile(label).getByText("-")).toBeInTheDocument();
      expect(tile(label).queryByText("0")).not.toBeInTheDocument();
    }
  });

  it("still says 0 when the roster loaded and the count really is none", () => {
    team = {
      members: [member()],
      invites: [],
      isLoading: false,
      isError: false,
    };
    render(<AdminTeam />);

    expect(tile("Pending Invites").getByText("0")).toBeInTheDocument();
    expect(tile("2FA Off").getByText("0")).toBeInTheDocument();
  });
});
