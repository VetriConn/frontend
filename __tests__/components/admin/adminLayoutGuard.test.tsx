/**
 * The one guard in front of every admin screen.
 *
 * The sidebar hides what a tier cannot use, and a URL typed or bookmarked
 * walks straight past a sidebar. Each screen used to answer that for itself:
 * draw its whole shell, "New event" and "Run scraper now" included, then say
 * it could not load, over stat tiles reading 0. The layout now decides it
 * once, from the same map the sidebar reads, and a refused screen is never
 * mounted at all.
 *
 * The real map and the real sidebar are used here on purpose. What matters
 * is that the two agree: every link the sidebar offers a tier has to be a
 * screen the guard lets that tier into.
 */

import {
  renderWithIntl as render,
  screen,
  within,
} from "@/test-utils/renderWithIntl";
import "@testing-library/jest-dom";
import AdminLayout from "@/app/(unlocalized)/(admin)/admin/layout";

let pathname = "/admin";
const replace = jest.fn();
jest.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ replace }),
}));

let profile: Record<string, unknown> | null = null;
let isLoading = false;
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: profile, isLoading, isError: false }),
}));

// Fetches notifications and the session for itself, and is not under test.
jest.mock("@/components/pages/admin/AdminTopBar", () => ({
  __esModule: true,
  default: () => null,
}));

const TIERS = {
  super_admin: { role: "admin", is_super_admin: true, admin_role: "super_admin" },
  reviewer: { role: "admin", admin_role: "reviewer" },
  moderator: { role: "admin", admin_role: "moderator" },
  billing: { role: "admin", admin_role: "billing" },
} as const;
type Tier = keyof typeof TIERS;

const DENIED = "You do not have access to this screen";

/** Stands in for whichever page the route would have rendered. */
const Page = () => (
  <div>
    <h1>The screen itself</h1>
    <button type="button">New event</button>
  </div>
);

const open = (tier: Tier, path: string) => {
  profile = TIERS[tier];
  pathname = path;
  return render(
    <AdminLayout>
      <Page />
    </AdminLayout>,
  );
};

beforeEach(() => {
  pathname = "/admin";
  profile = null;
  isLoading = false;
  replace.mockReset();
});

describe("AdminLayout guard", () => {
  it.each<[Tier, string]>([
    ["billing", "/admin/reports"],
    ["billing", "/admin/team"],
    ["billing", "/admin/events"],
    ["moderator", "/admin/jobs"],
    ["moderator", "/admin/companies"],
    ["reviewer", "/admin/users"],
    ["reviewer", "/admin/news"],
    ["reviewer", "/admin/telemetry"],
  ])("gives a %s the short panel on %s, not the screen", (tier, path) => {
    open(tier, path);

    expect(screen.getByRole("heading", { name: DENIED })).toBeInTheDocument();
    // Not the chrome with an apology under it: the page was never mounted,
    // so its action buttons and its requests never existed.
    expect(screen.queryByText("The screen itself")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "New event" }),
    ).not.toBeInTheDocument();
  });

  it("offers the way back to the dashboard from the panel", () => {
    open("billing", "/admin/reports");

    const main = screen.getByRole("main");
    expect(
      within(main).getByRole("link", { name: /back to dashboard/i }),
    ).toHaveAttribute("href", "/admin");
  });

  it.each<[Tier, string]>([
    ["reviewer", "/admin/users/64f0c0ffee"],
    ["billing", "/admin/community/64f0c0ffee"],
    ["moderator", "/admin/team/audit-log"],
  ])("covers a sub-route too: a %s on %s", (tier, path) => {
    // A detail route was the hole in the old exact-match lookup: the map
    // knew "/admin/users" and had never heard of "/admin/users/<id>".
    open(tier, path);
    expect(screen.getByRole("heading", { name: DENIED })).toBeInTheDocument();
    expect(screen.queryByText("The screen itself")).not.toBeInTheDocument();
  });

  it.each<[Tier, string]>([
    ["billing", "/admin"],
    ["billing", "/admin/support"],
    ["billing", "/admin/settings"],
    ["billing", "/admin/notifications"],
    ["reviewer", "/admin/jobs"],
    ["reviewer", "/admin/reports"],
    ["moderator", "/admin/users/64f0c0ffee"],
    ["moderator", "/admin/events"],
    ["super_admin", "/admin/team/audit-log"],
    ["super_admin", "/admin/telemetry"],
  ])("lets a %s into %s", (tier, path) => {
    open(tier, path);
    expect(screen.getByText("The screen itself")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: DENIED }),
    ).not.toBeInTheDocument();
  });

  it.each<Tier>(["super_admin", "reviewer", "moderator", "billing"])(
    "never refuses a %s a screen their own sidebar links to",
    (tier) => {
      const { unmount } = open(tier, "/admin");
      const hrefs = within(screen.getByRole("navigation"))
        .getAllByRole("link", { hidden: true })
        .map((link) => link.getAttribute("href") ?? "");
      unmount();

      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        const view = open(tier, href);
        expect(
          screen.queryByRole("heading", { name: DENIED }),
        ).not.toBeInTheDocument();
        view.unmount();
      }
    },
  );

  it("shows neither the screen nor the panel while the session is still loading", () => {
    // The tier is not known yet. Saying "no access" here would flash the
    // panel at every admin on every page load.
    isLoading = true;
    render(
      <AdminLayout>
        <Page />
      </AdminLayout>,
    );
    expect(screen.queryByText("The screen itself")).not.toBeInTheDocument();
    expect(screen.queryByText(DENIED)).not.toBeInTheDocument();
  });
});
