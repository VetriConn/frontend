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
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import AdminSidebar from "@/components/pages/admin/AdminSidebar";

let pathname = "/admin";
jest.mock("next/navigation", () => ({
  usePathname: () => pathname,
}));

jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: { role: "admin" } }),
}));

/**
 * The permission map, as an allowlist this test drives.
 *
 * Mocked rather than exercised through real roles because the thing under
 * test is what the sidebar DOES with an answer, not what lib/admin-
 * permissions answers. It also lets a child be denied while its parent is
 * allowed, which no real tier does today and the next one might.
 */
let allowed: string[] = [];
jest.mock("@/lib/admin-permissions", () => ({
  isSuperAdmin: () => false,
  canSeeAdminSurface: (_profile: unknown, href: string) =>
    allowed.includes(href),
}));

const COMMUNITY_ROUTES = ["/admin/community", "/admin/events", "/admin/news"];

const renderSidebar = () =>
  render(<AdminSidebar isMobileOpen={false} onCloseMobile={() => {}} />);

beforeEach(() => {
  pathname = "/admin";
  allowed = ["/admin", "/admin/jobs", ...COMMUNITY_ROUTES];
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
