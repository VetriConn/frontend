/**
 * The admin sidebar's one group.
 *
 * Posts, events and news are the three surfaces that are not the job board,
 * and they now sit together under Community, the same way the public site
 * groups them at /community. That grouping is the first use of NavItem's
 * `children`, and it brings three things that were previously either absent
 * or quietly wrong, so each has a test.
 *
 * A group's label is a toggle, not a link, which is why "Posts" has to be a
 * child even though it repeats the parent's own href. Drop it and the
 * moderation queue has no way in from the sidebar.
 *
 * Children have to be filtered by tier like anything else. Nothing needed
 * that until this group existed, and today its three children happen to
 * share the parent's tiers, so the filter changes no output. It is tested
 * because a child nobody checks is a 403 with a nav link on it.
 *
 * And the group has to be open when you are inside it. The old initial state
 * named "Jobs", a group that had stopped having children, so nothing ever
 * opened by itself.
 *
 * The last group of tests swaps the allowlist for the real map and checks
 * what each tier is actually shown. The dashboard body and the layout's
 * guard read that same map, so this is the list they are both held to: a
 * tier's sidebar, its dashboard links and the screens it may open by URL are
 * one set, not three.
 */

import { renderWithIntl as render, screen } from "@/test-utils/renderWithIntl";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import AdminSidebar from "@/components/pages/admin/AdminSidebar";

let pathname = "/admin";
jest.mock("next/navigation", () => ({
  usePathname: () => pathname,
}));

let profile: Record<string, unknown> = { role: "admin" };
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: profile }),
}));

/**
 * The permission map, as an allowlist this test drives.
 *
 * Mocked rather than exercised through real roles because the thing under
 * test is what the sidebar DOES with an answer, not what lib/admin-
 * permissions answers. It also lets a child be denied while its parent is
 * allowed, which no real tier does today and the next one might.
 *
 * `realMap` hands both questions to the real module instead, for the tests
 * at the bottom that are about what each real tier sees.
 */
let allowed: string[] = [];
let realMap = false;
jest.mock("@/lib/admin-permissions", () => {
  const actual = jest.requireActual<typeof import("@/lib/admin-permissions")>(
    "@/lib/admin-permissions",
  );
  return {
    isSuperAdmin: (who: Parameters<typeof actual.isSuperAdmin>[0]) =>
      realMap ? actual.isSuperAdmin(who) : false,
    canSeeAdminSurface: (
      who: Parameters<typeof actual.canSeeAdminSurface>[0],
      href: string,
    ) =>
      realMap ? actual.canSeeAdminSurface(who, href) : allowed.includes(href),
  };
});

const COMMUNITY_ROUTES = ["/admin/community", "/admin/events", "/admin/news"];

const renderSidebar = () =>
  render(<AdminSidebar isMobileOpen={false} onCloseMobile={() => {}} />);

beforeEach(() => {
  pathname = "/admin";
  allowed = ["/admin", "/admin/jobs", ...COMMUNITY_ROUTES];
  realMap = false;
  profile = { role: "admin" };
});

describe("AdminSidebar community group", () => {
  it("puts posts, events and news under one toggle", async () => {
    const user = userEvent.setup();
    renderSidebar();

    // A group, not a link: there is no top-level Events or News entry left.
    const toggle = screen.getByRole("button", { name: /community/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);

    expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute(
      "href",
      "/admin/community",
    );
    expect(screen.getByRole("link", { name: "Events" })).toHaveAttribute(
      "href",
      "/admin/events",
    );
    expect(screen.getByRole("link", { name: "News" })).toHaveAttribute(
      "href",
      "/admin/news",
    );
  });

  it("keeps a way into the moderation queue, which the toggle is not", () => {
    renderSidebar();
    // The parent's label does not navigate anywhere. Without the Posts child
    // the queue would be unreachable from here.
    expect(
      screen.queryByRole("link", { name: /^community$/i }),
    ).not.toBeInTheDocument();
  });

  it("opens the group the current route is in", () => {
    pathname = "/admin/news";
    renderSidebar();

    expect(screen.getByRole("button", { name: /community/i })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("link", { name: "News" })).toBeInTheDocument();
  });

  it("takes a collapsed group's links out of the tab order, and gives them back when it opens", async () => {
    // The group closes by height and opacity so it can animate, which hides
    // it from the eye and from nothing else. On /admin a keyboard user was
    // tabbing through Posts, Events and News without seeing any of them.
    const user = userEvent.setup();
    renderSidebar();

    const toggle = screen.getByRole("button", { name: /community/i });
    const region = document.getElementById(
      toggle.getAttribute("aria-controls") ?? "",
    );
    expect(region).not.toBeNull();
    expect(region).toContainElement(
      screen.getByText("Posts", { selector: "a" }),
    );
    expect(region?.hasAttribute("inert")).toBe(true);

    await user.click(toggle);

    expect(region?.hasAttribute("inert")).toBe(false);
  });

  it("leaves out a child the tier cannot act on", async () => {
    const user = userEvent.setup();
    allowed = ["/admin", "/admin/community", "/admin/events"];
    renderSidebar();

    await user.click(screen.getByRole("button", { name: /community/i }));

    expect(screen.getByRole("link", { name: "Events" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "News" }),
    ).not.toBeInTheDocument();
  });

  it("drops the group entirely when none of its routes is reachable", () => {
    allowed = ["/admin", "/admin/jobs"];
    renderSidebar();

    expect(
      screen.queryByRole("button", { name: /community/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Jobs" })).toBeInTheDocument();
  });
});

describe("AdminSidebar, by tier, on the real map", () => {
  /** Every route the sidebar links to, collapsed groups included. */
  const routes = () =>
    screen
      .getAllByRole("link", { hidden: true })
      .map((link) => link.getAttribute("href"))
      // The brand mark at the top is a second link to the dashboard.
      .filter((href, index, all) => all.indexOf(href) === index);

  const as = (tier: Record<string, unknown>) => {
    realMap = true;
    profile = { role: "admin", ...tier };
    renderSidebar();
  };

  it("shows a billing admin the dashboard and support, and nothing else", () => {
    as({ admin_role: "billing" });
    expect(routes()).toEqual(["/admin", "/admin/support"]);
  });

  it("shows a reviewer the job, company and report queues", () => {
    as({ admin_role: "reviewer" });
    expect(routes()).toEqual([
      "/admin",
      "/admin/jobs",
      "/admin/companies",
      "/admin/reports",
      "/admin/support",
    ]);
  });

  it("shows a moderator members, reports and the community group", () => {
    as({ admin_role: "moderator" });
    expect(routes()).toEqual([
      "/admin",
      "/admin/users",
      "/admin/reports",
      "/admin/community",
      "/admin/events",
      "/admin/news",
      "/admin/support",
    ]);
  });

  it("shows a super admin everything, and Team only to them", () => {
    as({ admin_role: "super_admin", is_super_admin: true });
    expect(routes()).toEqual([
      "/admin",
      "/admin/jobs",
      "/admin/companies",
      "/admin/users",
      "/admin/reports",
      "/admin/community",
      "/admin/events",
      "/admin/news",
      "/admin/support",
      "/admin/team",
    ]);
  });
});
