/**
 * The review queue's title column.
 *
 * A job role may run to 200 characters, the schema's limit, and the usual
 * way one gets there is an employer pasting the description into the title
 * field. Left alone it made its row five lines tall and squeezed the scam
 * warning beside it. The queue holds it to two lines and keeps the whole of
 * it one hover away.
 */

import {
  renderWithIntl as render,
  screen,
} from "@/test-utils/renderWithIntl";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import JobsTable from "@/components/pages/admin/JobsTable";
import type { AdminJob } from "@/hooks/useAdminJobQueue";

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

let jobs: AdminJob[] = [];
jest.mock("@/hooks/useAdminJobQueue", () => ({
  useAdminJobQueue: () => ({
    jobs,
    pagination: undefined,
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useAdminJobCounts: () => ({ counts: undefined, mutate: jest.fn() }),
  approveAdminJob: jest.fn(),
  rejectAdminJob: jest.fn(),
  unpublishAdminJob: jest.fn(),
}));

// The three children that fetch for themselves. None is under test, and the
// drawer's content is replaced by the id it was asked to show.
jest.mock("@/components/pages/admin/ScrapeJobsButton", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/components/pages/admin/ExternalJobsTable", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/components/pages/admin/AdminJobDetail", () => ({
  __esModule: true,
  default: ({ jobId }: { jobId: string }) => <p>Detail for {jobId}</p>,
}));

const LONG_ROLE =
  "Superintendent, maintenance and groundskeeping lead responsible for the day to day upkeep of four residential " +
  "buildings, their heating plant, their grounds and the seasonal staff who look after them through the winter";

const job = (over: Partial<AdminJob> = {}): AdminJob => ({
  id: "job-1",
  role: LONG_ROLE,
  company_name: "Maple Property Group",
  location: "Winnipeg, MB",
  employment_type: "Full-time",
  description: "",
  responsibilities: [],
  requirements: [],
  details: [],
  screening: [],
  status: "pending",
  submittedAt: "2026-12-01T12:00:00.000Z",
  employer: { id: "emp-1", verified: true },
  ...over,
});

beforeEach(() => {
  jobs = [job()];
});

describe("JobsTable title column", () => {
  it("holds a long role to two lines and keeps the whole of it in the title attribute", () => {
    render(<JobsTable />);

    const role = screen.getByText(LONG_ROLE);
    expect(role).toHaveAttribute("title", LONG_ROLE);
    expect(role).toHaveClass("line-clamp-2", "max-w-md");
    // break-word and not anywhere. With anywhere a table cell may be one
    // character wide, and this column was: once the other five had used the
    // panel, at tablet and small laptop widths, the role was drawn five or
    // six characters to a line. break-word keeps the column at least as
    // wide as its longest word and still breaks a token with no spaces.
    expect(role).toHaveClass("wrap-break-word");
    expect(role.className).not.toContain("anywhere");
  });

  it("still opens the job when the clamped role is pressed", async () => {
    const user = userEvent.setup();
    render(<JobsTable />);

    await user.click(screen.getByRole("button", { name: LONG_ROLE }));

    expect(screen.getByText("Detail for job-1")).toBeInTheDocument();
  });

  it("does not let a long role squeeze the scam warning beside it", () => {
    jobs = [job({ scam_flags: ["upfront_fee"] })];
    render(<JobsTable />);

    const warning = screen.getByTitle("Scam signals: upfront_fee");
    expect(warning.className).toContain("shrink-0");
  });
});
