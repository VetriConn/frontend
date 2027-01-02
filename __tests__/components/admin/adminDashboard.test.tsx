/**
 * The admin dashboard body, tier by tier.
 *
 * Every tier may open the dashboard, so it has to be filtered the way the
 * sidebar is, and it was not: "Approve Jobs", "Review Companies", "View all"
 * and every Recent Activity row were links into queues a moderator or a
 * billing admin cannot use, each one ending on "Couldn't load jobs". These
 * tests hold the body to the same map as the sidebar, using the real map.
 *
 * The second group is the zeros. The overview hook hands back zeros while it
 * loads and when the request fails, and a zero on a stat tile reads as a
 * fact.
 */

import {
  renderWithIntl as render,
  screen,
  within,
} from "@/test-utils/renderWithIntl";
import "@testing-library/jest-dom";
import AdminDashboard from "@/components/pages/admin/AdminDashboard";

let profile: Record<string, unknown> | null = null;
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: profile }),
}));

/** What useAdminOverview hands the dashboard. */
interface Overview {
  stats: {
    jobsPending: number;
    activeJobs: number;
    companies: number;
    users: number;
    companiesPending: number;
    openReports: number;
    activeJobsThisWeek: number;
    companiesThisWeek: number;
    usersThisWeek: number;
  };
  recentActivity: {
    id: string;
    title: string;
    company: string;
    status: "pending" | "approved" | "rejected";
    date: string;
  }[];
}

/** The hook's own fallback: what it returns while loading and on failure. */
const EMPTY: Overview = {
  stats: {
    jobsPending: 0,
    activeJobs: 0,
    companies: 0,
    users: 0,
    companiesPending: 0,
    openReports: 0,
    activeJobsThisWeek: 0,
    companiesThisWeek: 0,
    usersThisWeek: 0,
  },
  recentActivity: [],
};

const LOADED: Overview = {
  stats: {
    ...EMPTY.stats,
    jobsPending: 4,
    activeJobs: 27,
    companies: 12,
    users: 310,
    activeJobsThisWeek: 3,
    companiesThisWeek: 0,
    usersThisWeek: 9,
  },
  recentActivity: [
    {
      id: "job-1",
      title: "Warehouse supervisor",
      company: "Northern Freight",
      status: "pending",
      date: "2026-12-30T15:00:00.000Z",
    },
  ],
};

let overview: {
  data: Overview;
  isLoading: boolean;
  isError: boolean;
  mutate: jest.Mock;
} = {
  data: LOADED,
  isLoading: false,
  isError: false,
  mutate: jest.fn(),
};
jest.mock("@/hooks/useAdminOverview", () => ({
  useAdminOverview: () => overview,
}));

const superAdmin = { role: "admin", is_super_admin: true, admin_role: "super_admin" };
const reviewer = { role: "admin", admin_role: "reviewer" };
const moderator = { role: "admin", admin_role: "moderator" };
const billing = { role: "admin", admin_role: "billing" };

/** The tile whose label is `label`, as the element holding label and value. */
const tile = (label: string) => {
  const heading = screen.getByText(label);
  const box = heading.parentElement;
  if (!box) throw new Error(`no tile for ${label}`);
  return within(box);
};

const jobLinks = () =>
  screen
    .queryAllByRole("link")
    .filter((link) => link.getAttribute("href")?.startsWith("/admin/jobs"));

beforeEach(() => {
  profile = superAdmin;
  overview = { data: LOADED, isLoading: false, isError: false, mutate: jest.fn() };
});

describe("AdminDashboard, by tier", () => {
  it.each([
    ["a super admin", superAdmin],
    ["a reviewer", reviewer],
  ])("offers %s the job and company queues", (_who, tier) => {
    profile = tier;
    render(<AdminDashboard />);

    expect(screen.getByRole("link", { name: /approve jobs/i })).toHaveAttribute(
      "href",
      "/admin/jobs",
    );
    expect(
      screen.getByRole("link", { name: /review companies/i }),
    ).toHaveAttribute("href", "/admin/companies");
    expect(screen.getByRole("link", { name: /view all/i })).toHaveAttribute(
      "href",
      "/admin/jobs",
    );
    expect(
      screen.getByRole("link", { name: "Warehouse supervisor" }),
    ).toHaveAttribute("href", "/admin/jobs?job=job-1");
    expect(
      screen.getByRole("link", { name: "Open Warehouse supervisor" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Jobs Pending Review")).toBeInTheDocument();
  });

  it.each([
    ["a moderator", moderator],
    ["a billing admin", billing],
  ])("offers %s no way into a queue they cannot use", (_who, tier) => {
    profile = tier;
    render(<AdminDashboard />);

    expect(
      screen.queryByRole("link", { name: /approve jobs/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /review companies/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /view all/i }),
    ).not.toBeInTheDocument();
    // Not one link into the jobs screen is left anywhere in the body.
    expect(jobLinks()).toEqual([]);
    expect(
      screen
        .queryAllByRole("link")
        .filter((link) => link.getAttribute("href") === "/admin/companies"),
    ).toEqual([]);
  });

  it.each([
    ["a moderator", moderator],
    ["a billing admin", billing],
  ])("still tells %s what was submitted, as text", (_who, tier) => {
    profile = tier;
    render(<AdminDashboard />);

    // The activity itself is news to every tier. Only opening it is a
    // review action.
    expect(screen.getByText("Warehouse supervisor")).toBeInTheDocument();
    expect(screen.getByText("Northern Freight")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Warehouse supervisor" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["a moderator", moderator],
    ["a billing admin", billing],
  ])("does not hand %s the review to-do tile, and keeps the platform's size", (_who, tier) => {
    profile = tier;
    render(<AdminDashboard />);

    expect(screen.queryByText("Jobs Pending Review")).not.toBeInTheDocument();
    expect(screen.queryByText("Awaiting moderation")).not.toBeInTheDocument();
    expect(tile("Active Jobs").getByText("27")).toBeInTheDocument();
    expect(tile("Companies Registered").getByText("12")).toBeInTheDocument();
    expect(tile("Users Registered").getByText("310")).toBeInTheDocument();
  });
});

describe("AdminDashboard, when the numbers are not known", () => {
  const TILES = [
    "Jobs Pending Review",
    "Active Jobs",
    "Companies Registered",
    "Users Registered",
  ];

  it("shows the numbers once the overview has answered", () => {
    render(<AdminDashboard />);
    expect(tile("Jobs Pending Review").getByText("4")).toBeInTheDocument();
    expect(tile("Active Jobs").getByText("+3 this week")).toBeInTheDocument();
    // A real zero is still a zero: no companies joined this week.
    expect(
      tile("Companies Registered").getByText("+0 this week"),
    ).toBeInTheDocument();
  });

  it("shows a dash on every tile while the overview loads", () => {
    overview = { data: EMPTY, isLoading: true, isError: false, mutate: jest.fn() };
    render(<AdminDashboard />);

    for (const label of TILES) {
      expect(tile(label).getByText("-")).toBeInTheDocument();
      expect(tile(label).queryByText("0")).not.toBeInTheDocument();
    }
    expect(screen.queryByText(/this week/)).not.toBeInTheDocument();
  });

  it("shows a dash, never 0, when the overview request failed", () => {
    overview = { data: EMPTY, isLoading: false, isError: true, mutate: jest.fn() };
    render(<AdminDashboard />);

    for (const label of TILES) {
      expect(tile(label).getByText("-")).toBeInTheDocument();
      expect(tile(label).queryByText("0")).not.toBeInTheDocument();
    }
    // "+0 this week" would be the same false fact in smaller type.
    expect(screen.queryByText(/this week/)).not.toBeInTheDocument();
  });

  it("says the activity could not be loaded, instead of calling it empty", () => {
    overview = { data: EMPTY, isLoading: false, isError: true, mutate: jest.fn() };
    render(<AdminDashboard />);

    expect(screen.getByText(/couldn't load recent activity/i)).toBeInTheDocument();
    expect(screen.queryByText("No recent activity yet.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("calls it empty only when it loaded and was empty", () => {
    overview = { data: EMPTY, isLoading: false, isError: false, mutate: jest.fn() };
    render(<AdminDashboard />);

    expect(screen.getByText("No recent activity yet.")).toBeInTheDocument();
    expect(
      screen.queryByText(/couldn't load recent activity/i),
    ).not.toBeInTheDocument();
    // Loaded and genuinely zero: now the 0 is a fact and is shown as one.
    expect(tile("Jobs Pending Review").getByText("0")).toBeInTheDocument();
  });
});
