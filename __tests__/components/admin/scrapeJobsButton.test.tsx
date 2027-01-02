/**
 * "Run scraper now" reports what the run did.
 *
 * The endpoint answers one run object, { results: [...] }. The client read it
 * as a per-source summary, so the toast said "NaN new, NaN updated, NaN
 * skipped", and a source that failed (which still comes back inside a 200)
 * got the green "Scrape complete".
 */
import React from "react";
import { renderWithIntl as render, screen, fireEvent, waitFor } from "@/test-utils/renderWithIntl";
import ScrapeJobsButton from "@/components/pages/admin/ScrapeJobsButton";

const showToast = jest.fn();
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

const triggerJobScrape = jest.fn();
jest.mock("@/lib/api", () => ({
  triggerJobScrape: (pages?: number) => triggerJobScrape(pages),
}));

const run = async () => {
  render(<ScrapeJobsButton />);
  fireEvent.click(screen.getByRole("button", { name: "Run scraper now" }));
  await waitFor(() => expect(showToast).toHaveBeenCalled());
  return showToast.mock.calls[0][0] as { type: string; title: string; description: string };
};

describe("ScrapeJobsButton", () => {
  beforeEach(() => {
    showToast.mockClear();
    triggerJobScrape.mockReset();
  });

  it("adds up the sources", async () => {
    triggerJobScrape.mockResolvedValue([
      { source: "job-bank", found: 10, inserted: 3, updated: 6, skipped: 1 },
      { source: "other", found: 4, inserted: 1, updated: 2, skipped: 1 },
    ]);
    const toast = await run();
    expect(toast.type).toBe("success");
    expect(toast.description).toBe("4 new, 8 updated, 2 skipped.");
  });

  it("says so when a source failed", async () => {
    triggerJobScrape.mockResolvedValue([
      { source: "job-bank", found: 0, inserted: 0, updated: 0, skipped: 0, error: "503 from source" },
    ]);
    const toast = await run();
    expect(toast.type).toBe("error");
    expect(toast.title).toBe("Scrape failed");
    expect(toast.description).toContain("503 from source");
  });

  it("lists each source on its own line, and marks the one that failed", async () => {
    // The news scraper has three feeds. Joined into one sentence, the feed
    // that failed sat in the middle of a 170-character run-on.
    triggerJobScrape.mockResolvedValue([
      { source: "feed-a", found: 5, inserted: 1, updated: 4, skipped: 0 },
      { source: "feed-b", found: 0, inserted: 0, updated: 0, skipped: 0, error: "no entries" },
    ]);
    await run();

    const lines = screen.getAllByRole("listitem");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toHaveTextContent("feed-a 5 found, 1 new, 4 updated");
    expect(lines[1]).toHaveTextContent("feed-b no entries");
    expect(lines[1].className).toContain("text-rose-700");
    expect(lines[0].className).not.toContain("text-rose-700");
  });

  it("does not call a paused source a failure", async () => {
    triggerJobScrape.mockResolvedValue([
      { source: "job-bank", found: 0, inserted: 0, updated: 0, skipped: 0, error: "paused" },
    ]);
    const toast = await run();
    expect(toast.type).toBe("success");

    // And the line for it agrees with the toast: reported, not marked failed.
    const line = screen.getByRole("listitem");
    expect(line).toHaveTextContent("job-bank paused");
    expect(line.className).not.toContain("text-rose-700");
  });
});
