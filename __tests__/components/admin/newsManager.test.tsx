/**
 * The news moderation screen.
 *
 * Three things here are easy to get wrong and expensive to get wrong, so each
 * has a test rather than a comment.
 *
 * The attribution. Canada.ca allows a credited excerpt and a link, so every
 * row has to name the publisher and point at the department's own page. A
 * console that quietly dropped either would be the first place that stopped
 * being true.
 *
 * The reversal. Hiding asks why and restoring has to ask as well: the
 * NEWS_VISIBILITY_CHANGED audit entry is the only record either direction
 * leaves, because the item itself is overwritten by the next feed run.
 *
 * The scrape button. It has its own permission, news.fetch, which both tiers
 * this screen is for now hold, so a moderator is offered it as a super admin
 * is. It used to be super admins alone, which left the people who moderate
 * the headlines unable to ask for fresh ones.
 */

import { screen, waitFor } from "@testing-library/react";
import { renderWithIntl as rtlRender } from "@/test-utils/renderWithIntl";
import { SWRConfig } from "swr";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import NewsManager from "@/components/pages/admin/NewsManager";

const adminListNews = jest.fn();
const adminSetNewsVisibility = jest.fn();
const triggerNewsScrape = jest.fn();

jest.mock("@/lib/api/news", () => ({
  adminListNews: (...args: unknown[]) => adminListNews(...args),
  adminSetNewsVisibility: (...args: unknown[]) =>
    adminSetNewsVisibility(...args),
  triggerNewsScrape: (...args: unknown[]) => triggerNewsScrape(...args),
}));

const showToast = jest.fn();
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

let profile: Record<string, unknown> | null = null;
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: profile }),
}));

/** A fresh SWR cache per test, or the first response is handed to them all. */
const render = () =>
  rtlRender(
    <SWRConfig value={{ provider: () => new Map() }}>
      <NewsManager />
    </SWRConfig>,
  );

const item = (over: Record<string, unknown> = {}) => ({
  _id: "news-1",
  title: "Minister announces supports for veterans",
  excerpt: "The Honourable minister announced new supports today.",
  url: "https://www.canada.ca/en/veterans-affairs-canada/news/2026/12/supports.html",
  publisher: "Veterans Affairs Canada",
  source_name: "News: Veterans Affairs Canada",
  category: "veterans",
  published_at: "2026-12-03T14:00:00.000Z",
  hidden: false,
  ...over,
});

const superAdmin = { role: "admin", is_super_admin: true };
const moderator = { role: "admin", admin_role: "moderator" };
const reviewer = { role: "admin", admin_role: "reviewer" };
const billing = { role: "admin", admin_role: "billing" };

beforeEach(() => {
  adminListNews.mockReset();
  adminSetNewsVisibility.mockReset();
  triggerNewsScrape.mockReset();
  showToast.mockReset();
  profile = moderator;
  adminListNews.mockResolvedValue({ news: [item()], pagination: undefined });
  adminSetNewsVisibility.mockResolvedValue(item({ hidden: true }));
});

describe("NewsManager", () => {
  it("credits the publisher and links to the department's own page", async () => {
    render();

    const link = await screen.findByRole("link", {
      name: "Minister announces supports for veterans",
    });
    expect(link).toHaveAttribute("href", item().url);
    // Third-party content: the tab it opens must not get a handle on this one.
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    // Twice in the markup, once on screen: its own column where there is
    // room, and the line under the headline where there is not. jsdom applies
    // no breakpoints, so it sees both, and exactly both: lose either one and
    // some width of screen has stopped crediting the department.
    expect(screen.getAllByText("Veterans Affairs Canada")).toHaveLength(2);
    expect(
      screen.getByText("News: Veterans Affairs Canada"),
    ).toBeInTheDocument();
  });

  it("hides a headline with the reason the admin typed", async () => {
    const user = userEvent.setup();
    render();
    await screen.findByText("Minister announces supports for veterans");

    await user.click(screen.getByRole("button", { name: /row actions/i }));
    await user.click(screen.getByRole("menuitem", { name: "Hide" }));

    await user.type(
      screen.getByRole("textbox"),
      "Duplicate of an earlier release",
    );
    await user.click(screen.getByRole("button", { name: "Hide Headline" }));

    await waitFor(() =>
      expect(adminSetNewsVisibility).toHaveBeenCalledWith(
        "news-1",
        true,
        "Duplicate of an earlier release",
      ),
    );
    expect(showToast).toHaveBeenCalledWith(
      expect.objectContaining({ type: "success", title: "Headline hidden" }),
    );
  });

  it("asks why a headline is being restored, exactly as hiding does", async () => {
    const user = userEvent.setup();
    adminListNews.mockResolvedValue({
      news: [item({ hidden: true })],
      pagination: undefined,
    });
    render();
    await screen.findByText("Minister announces supports for veterans");

    await user.click(screen.getByRole("button", { name: /row actions/i }));
    await user.click(screen.getByRole("menuitem", { name: "Restore" }));

    const confirm = screen.getByRole("button", { name: "Restore Headline" });
    // The reason is not optional on the way back up either: an empty one
    // leaves the button unusable.
    expect(confirm).toBeDisabled();

    await user.type(screen.getByRole("textbox"), "Hidden by mistake");
    await user.click(confirm);

    await waitFor(() =>
      expect(adminSetNewsVisibility).toHaveBeenCalledWith(
        "news-1",
        false,
        "Hidden by mistake",
      ),
    );
  });

  it("says so when the change was refused, rather than claiming it worked", async () => {
    const user = userEvent.setup();
    adminSetNewsVisibility.mockRejectedValue(new Error("Forbidden"));
    render();
    await screen.findByText("Minister announces supports for veterans");

    await user.click(screen.getByRole("button", { name: /row actions/i }));
    await user.click(screen.getByRole("menuitem", { name: "Hide" }));
    await user.type(screen.getByRole("textbox"), "Not relevant");
    await user.click(screen.getByRole("button", { name: "Hide Headline" }));

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          title: "Couldn't hide the headline",
        }),
      ),
    );
  });

  it.each([
    ["a super admin", superAdmin],
    ["a moderator", moderator],
  ])("offers the scraper to %s", async (_who, tier) => {
    profile = tier;
    render();
    await screen.findByText("Minister announces supports for veterans");
    expect(
      screen.getByRole("button", { name: /fetch headlines now/i }),
    ).toBeInTheDocument();
  });

  it.each([
    // Holds news.fetch, but this is not their screen: the layout never
    // mounts it for them, and the component does not rely on that.
    ["a reviewer", reviewer],
    ["a billing admin", billing],
  ])("does not offer the scraper to %s", async (_who, tier) => {
    profile = tier;
    render();
    await screen.findByText("Minister announces supports for veterans");
    expect(
      screen.queryByRole("button", { name: /fetch headlines now/i }),
    ).not.toBeInTheDocument();
  });

  it("runs the fetch when a moderator presses the button", async () => {
    const user = userEvent.setup();
    triggerNewsScrape.mockResolvedValue([]);
    render();
    await screen.findByText("Minister announces supports for veterans");

    await user.click(
      screen.getByRole("button", { name: /fetch headlines now/i }),
    );

    await waitFor(() => expect(triggerNewsScrape).toHaveBeenCalledTimes(1));
  });

  it("holds a long headline to two lines and keeps the whole of it in the title attribute", async () => {
    // No length limit on a scraped headline, and real ones pass 220.
    const long =
      "Government of Canada announces new funding to support veterans and their families through employment programs " +
      "in communities across the country, including rural and remote regions, in partnership with provincial ministries";
    adminListNews.mockResolvedValue({
      news: [item({ title: long })],
      pagination: undefined,
    });
    render();

    const headline = await screen.findByText(long);
    expect(headline).toHaveAttribute("title", long);
    expect(headline).toHaveClass("line-clamp-2", "max-w-md");
    // The same wrapping rule as the other three tables that share
    // AdminClampedTitle: a long token breaks, an ordinary word does not.
    expect(headline).toHaveClass("wrap-break-word");
    expect(headline.className).not.toContain("anywhere");
    // Still the link to the department's page, clamped or not.
    expect(headline.closest("a")).toHaveAttribute("href", item().url);
  });

  it("folds the loading rows with the header, so neither has a column the other lacks", () => {
    // Never resolves: the table stays in its loading state for the assertion.
    adminListNews.mockReturnValue(new Promise(() => {}));
    render();

    const header = [...document.querySelectorAll("thead th")].map(
      (cell) => cell.className,
    );
    const firstLoadingRow = [
      ...document.querySelectorAll("tbody tr")[0].children,
    ].map((cell) => cell.className);

    expect(firstLoadingRow).toHaveLength(header.length);
    // Publisher and Published are the two that fold, and they fold at the
    // same widths in both places. jsdom applies no breakpoints, so this reads
    // the classes that decide it rather than what a screen would show.
    for (const column of [1, 2]) {
      const fold = header[column].split(" ").filter((name) => /hidden|table-cell/.test(name));
      expect(fold.length).toBeGreaterThan(0);
      for (const name of fold) expect(firstLoadingRow[column]).toContain(name);
    }
  });

  it("asks the API for the right slice when the tab changes", async () => {
    const user = userEvent.setup();
    render();
    await screen.findByText("Minister announces supports for veterans");
    expect(adminListNews).toHaveBeenCalledWith(undefined, 1);

    await user.click(screen.getByRole("tab", { name: "Hidden" }));
    await waitFor(() => expect(adminListNews).toHaveBeenCalledWith(true, 1));

    await user.click(screen.getByRole("tab", { name: "Visible" }));
    // false, not undefined: "visible" is a filter, and dropping it as falsy
    // would quietly show the hidden ones too.
    await waitFor(() => expect(adminListNews).toHaveBeenCalledWith(false, 1));
  });
});
