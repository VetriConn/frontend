/**
 * The external-jobs table is the only place scraped listings are visible.
 *
 * They arrive already approved from a trusted source, so the review queue
 * deliberately excludes them — which left them unmanageable: no count, no
 * listing, and no way to remove one. The duplicates that prompted this table
 * could only be seen from the public job board.
 */

import {
  renderWithIntl as rtlRender,
  screen,
  waitFor,
} from "@/test-utils/renderWithIntl";
import { SWRConfig } from "swr";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import ExternalJobsTable from "@/components/pages/admin/ExternalJobsTable";

const listExternalJobs = jest.fn();
const deleteExternalJob = jest.fn();

jest.mock("@/lib/api/jobs", () => ({
  adminListExternalJobs: (...args: unknown[]) => listExternalJobs(...args),
  adminDeleteExternalJob: (...args: unknown[]) => deleteExternalJob(...args),
}));

const showToast = jest.fn();
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

/**
 * A fresh SWR cache per test. Without it the first test's response is cached
 * under ["admin-external-jobs", 1, ""] and handed to every later one — the
 * same key-is-not-identity trap as hooks/useSessionCache, in miniature.
 */
const render = (ui: React.ReactElement) =>
  rtlRender(<SWRConfig value={{ provider: () => new Map() }}>{ui}</SWRConfig>);

const job = (over: Record<string, unknown> = {}) => ({
  _id: "job-1",
  role: "food service supervisor",
  company_name: "Subway Restaurant",
  location: "Calgary (AB)",
  compensation: { min: 19.5, currency: "CAD", basis: "hourly" },
  external_url: "https://www.jobbank.gc.ca/jobsearch/jobposting/50251117",
  last_scraped_at: "2026-09-09T12:00:00.000Z",
  ...over,
});

beforeEach(() => {
  listExternalJobs.mockReset();
  deleteExternalJob.mockReset();
  showToast.mockReset();
  listExternalJobs.mockResolvedValue({ jobs: [job()], pagination: undefined });
});

describe("ExternalJobsTable", () => {
  it("lists what the scraper put on the board", async () => {
    render(<ExternalJobsTable />);

    expect(await screen.findByText("food service supervisor")).toBeInTheDocument();
    expect(screen.getByText("Subway Restaurant")).toBeInTheDocument();
    expect(screen.getByText("Calgary (AB)")).toBeInTheDocument();
  });

  it("holds a long role to two lines and keeps the whole of it in the title attribute", async () => {
    // Scraped roles are whatever the source typed, up to the 200 the schema
    // allows.
    const long =
      "food service supervisor and shift lead for the evening and weekend rota at a busy downtown counter, " +
      "including opening and closing duties, cash reconciliation and the training of new part time staff";
    listExternalJobs.mockResolvedValue({
      jobs: [job({ role: long })],
      pagination: undefined,
    });
    render(<ExternalJobsTable />);

    const role = await screen.findByText(long);
    expect(role).toHaveAttribute("title", long);
    expect(role).toHaveClass("line-clamp-2", "max-w-md");
    // The column this was found on: six columns, and the role is plain text
    // here, so a role squeezed to a few characters a line had nothing to
    // press for the rest of it. break-word keeps the column at least as wide
    // as its longest word (see AdminClampedTitle).
    expect(role).toHaveClass("wrap-break-word");
    expect(role.className).not.toContain("anywhere");
  });

  it("says an unpaid listing is unpaid, not that its pay is not set", async () => {
    listExternalJobs.mockResolvedValue({
      jobs: [
        job({ compensation: { currency: "CAD", basis: "volunteer" } }),
        job({ _id: "job-2", role: "line cook", compensation: undefined }),
      ],
      pagination: undefined,
    });
    render(<ExternalJobsTable />);

    // Two different facts, and the column used to print "Not set" for both.
    expect(await screen.findByText("Volunteer, unpaid")).toBeInTheDocument();
    expect(screen.getAllByText("Not set")).toHaveLength(1);
  });

  it("links each row back to the source, safely", async () => {
    render(<ExternalJobsTable />);

    const link = await screen.findByRole("link", { name: /open .*food service supervisor.* at the source/i });
    expect(link).toHaveAttribute("href", job().external_url);
    // A listing is third-party content; the tab it opens must not get a
    // handle on this one.
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("flags a listing no run has seen since it was inserted", async () => {
    listExternalJobs.mockResolvedValue({
      jobs: [job({ last_scraped_at: undefined })],
      pagination: undefined,
    });
    render(<ExternalJobsTable />);

    // last_scraped_at is what the stale sweep measures, so its absence is the
    // one piece of provenance worth surfacing in the row itself.
    expect(await screen.findByText("Not refreshed")).toBeInTheDocument();
  });

  it("asks before deleting, and says the scraper will bring it back", async () => {
    const user = userEvent.setup();
    deleteExternalJob.mockResolvedValue(undefined);
    render(<ExternalJobsTable />);

    await user.click(
      await screen.findByRole("button", { name: /delete .*food service supervisor/i }),
    );

    expect(await screen.findByText(/next scrape brings it back/i)).toBeInTheDocument();
    expect(deleteExternalJob).not.toHaveBeenCalled();

    // Deleting a scraped listing is the one irreversible job action, so the
    // dialog will not let it through until the admin says why. Clicking
    // straight past the reason must do nothing.
    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    expect(deleteExternalJob).not.toHaveBeenCalled();

    await user.type(
      screen.getByLabelText(/reason/i),
      "source took the posting down",
    );
    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    await waitFor(() =>
      expect(deleteExternalJob).toHaveBeenCalledWith(
        "job-1",
        "source took the posting down",
      ),
    );
  });

  it("searches by role, company or location", async () => {
    const user = userEvent.setup();
    render(<ExternalJobsTable />);
    await screen.findByText("food service supervisor");

    await user.type(
      screen.getByRole("searchbox", { name: /search external jobs/i }),
      "cook",
    );

    await waitFor(() =>
      expect(listExternalJobs).toHaveBeenLastCalledWith(1, 20, "cook"),
    );
  });

  it("says so when the board is empty rather than showing a bare table", async () => {
    listExternalJobs.mockResolvedValue({ jobs: [], pagination: undefined });
    render(<ExternalJobsTable />);

    expect(await screen.findByText("No external jobs")).toBeInTheDocument();
    expect(
      screen.getByText(/run the scraper to pull listings/i),
    ).toBeInTheDocument();
  });
});
