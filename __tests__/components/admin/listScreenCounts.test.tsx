/**
 * Tiles that are counted from a list, when the list is not known.
 *
 * Two console screens count their own table: Support Tickets (all three
 * tiles) and User Management (the "Showing" tile). While the list loads, and
 * when the request fails, each hook hands back an empty list, and counting
 * that printed 0: "Open Tickets 0" under a "Couldn't load" banner. A zero on
 * a tile reads as a fact. Every other console screen shows a dash for a
 * count it does not have, and these two now do too.
 */

import { screen, within } from "@testing-library/react";
import { renderWithIntl as render } from "@/test-utils/renderWithIntl";
import "@testing-library/jest-dom";
import SupportTickets from "@/components/pages/admin/SupportTickets";
import UserManagement from "@/components/pages/admin/UserManagement";
import type { AdminTicket } from "@/hooks/useAdminSupport";
import type { AdminUser } from "@/hooks/useAdminUsers";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({
    userProfile: { id: "admin-1", full_name: "Morgan Lee", role: "admin" },
  }),
}));

let ticketList: { tickets: AdminTicket[]; isLoading: boolean; isError: boolean };
jest.mock("@/hooks/useAdminSupport", () => ({
  ...jest.requireActual("@/hooks/useAdminSupport"),
  useAdminSupportTickets: () => ({
    ...ticketList,
    pagination: undefined,
    mutate: jest.fn(),
  }),
}));

let userList: { users: AdminUser[]; isLoading: boolean; isError: boolean };
jest.mock("@/hooks/useAdminUsers", () => ({
  useAdminUsers: () => ({
    ...userList,
    total: userList.users.length,
    totalPages: 1,
    mutate: jest.fn(),
  }),
  useAdminMemberCounts: () => ({ counts: undefined, mutate: jest.fn() }),
}));

const ticket = (over: Partial<AdminTicket> = {}): AdminTicket => ({
  id: "ticket-1",
  reference: "VC-1001",
  subject: "Cannot upload a resume",
  description: "The upload button does nothing.",
  submitter: { id: "user-1", name: "Dana Whitfield", email: "dana@example.com" },
  type: "bug_report",
  priority: "medium",
  status: "open",
  assignedTo: null,
  createdAt: "2026-12-20T12:00:00.000Z",
  updatedAt: "2026-12-20T12:00:00.000Z",
  responses: [],
  ...over,
});

const user = (over: Partial<AdminUser> = {}): AdminUser => ({
  id: "user-1",
  full_name: "Dana Whitfield",
  email: "dana@example.com",
  registeredAt: "2026-11-02T12:00:00.000Z",
  applications: 2,
  status: "active",
  ...over,
});

/** The tile whose label is `label`, as the element holding label and value. */
const tile = (label: string) => {
  // A tile's label is a <p> with the value after it; the same words can
  // also be a filter option or a column heading.
  const heading = screen
    .getAllByText(label)
    .find((node) => node.tagName === "P" && node.nextElementSibling);
  const box = heading?.parentElement;
  if (!box) throw new Error(`no tile for ${label}`);
  return within(box);
};

const TICKET_TILES = ["Total Tickets", "Open Tickets", "Critical Unresolved"];

describe("Support Tickets stat tiles", () => {
  it("counts the tickets once they have arrived", () => {
    ticketList = {
      tickets: [
        ticket(),
        ticket({ id: "ticket-2", status: "in_progress", priority: "critical" }),
        ticket({ id: "ticket-3", status: "resolved", priority: "critical" }),
      ],
      isLoading: false,
      isError: false,
    };
    render(<SupportTickets />);

    expect(tile("Total Tickets").getByText("3")).toBeInTheDocument();
    expect(tile("Open Tickets").getByText("1")).toBeInTheDocument();
    expect(tile("Critical Unresolved").getByText("1")).toBeInTheDocument();
  });

  it("shows a dash on every tile while the tickets load", () => {
    ticketList = { tickets: [], isLoading: true, isError: false };
    render(<SupportTickets />);

    for (const label of TICKET_TILES) {
      expect(tile(label).getByText("-")).toBeInTheDocument();
      expect(tile(label).queryByText("0")).not.toBeInTheDocument();
    }
  });

  it("shows a dash, never 0, when the tickets could not be loaded", () => {
    ticketList = { tickets: [], isLoading: false, isError: true };
    render(<SupportTickets />);

    for (const label of TICKET_TILES) {
      expect(tile(label).getByText("-")).toBeInTheDocument();
      expect(tile(label).queryByText("0")).not.toBeInTheDocument();
    }
  });

  it("still says 0 when the queue loaded and really is empty", () => {
    ticketList = { tickets: [], isLoading: false, isError: false };
    render(<SupportTickets />);

    for (const label of TICKET_TILES) {
      expect(tile(label).getByText("0")).toBeInTheDocument();
    }
  });
});

describe("User Management, the Showing tile", () => {
  it("counts the rows once the page has arrived", () => {
    userList = {
      users: [user(), user({ id: "user-2", email: "lee@example.com" })],
      isLoading: false,
      isError: false,
    };
    render(<UserManagement />);

    expect(tile("Showing").getByText("2")).toBeInTheDocument();
  });

  it("shows a dash while the page loads", () => {
    userList = { users: [], isLoading: true, isError: false };
    render(<UserManagement />);

    expect(tile("Showing").getByText("-")).toBeInTheDocument();
  });

  it("shows a dash, never 0, when the page could not be loaded", () => {
    userList = { users: [], isLoading: false, isError: true };
    render(<UserManagement />);

    expect(tile("Showing").getByText("-")).toBeInTheDocument();
    expect(tile("Showing").queryByText("0")).not.toBeInTheDocument();
  });

  it("still says 0 when the page loaded and nobody matched", () => {
    userList = { users: [], isLoading: false, isError: false };
    render(<UserManagement />);

    expect(tile("Showing").getByText("0")).toBeInTheDocument();
  });
});
