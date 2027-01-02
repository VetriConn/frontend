/**
 * What the dashboard says an unpaid role pays.
 *
 * The volunteer basis was shown on the public board and nowhere else. The
 * dashboard's cards each asked the salary formatter for a figure, got null because
 * a volunteer role has none, and filled the gap themselves: "Competitive" on
 * the latest-jobs strip and on saved jobs, nothing at all in the find-jobs
 * results. Five unpaid roles were advertised to signed-in members as paying
 * "Competitive".
 *
 * Each surface is rendered here with three listings side by side, because
 * the fix has to tell them apart: unpaid, a stated figure, and pay that is
 * simply not stated. Only the last may read "Competitive".
 */

import { renderWithIntl as render, screen, within } from "@/test-utils/renderWithIntl";
import "@testing-library/jest-dom";
import { SWRConfig } from "swr";
import RecommendedJobs from "@/components/ui/RecommendedJobs";
import { JobResultsList } from "@/components/ui/JobResultsList";
import SavedJobsPage from "@/app/(unlocalized)/dashboard/saved-jobs/page";
import { getRecommendedJobs } from "@/lib/api";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import type { JobsResponse } from "@/types/api";
import type { Job } from "@/types/job";

jest.mock("@/lib/api", () => ({ getRecommendedJobs: jest.fn() }));

jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: { id: "u1" } }),
}));

jest.mock("@/hooks/useSavedJobs", () => ({ useSavedJobs: jest.fn() }));

jest.mock("@/components/auth/AuthGuard", () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// JobResultCard reaches for the router and the local draft store; neither is
// what these assert, and neither exists under jsdom.
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/lib/applicationDrafts", () => ({
  hasApplicationDraft: jest.fn(async () => false),
}));

const mockedRecommended = getRecommendedJobs as jest.MockedFunction<
  typeof getRecommendedJobs
>;
const mockedSaved = useSavedJobs as jest.MockedFunction<typeof useSavedJobs>;

const listing = (
  id: string,
  role: string,
  compensation: JobsResponse["compensation"],
): JobsResponse =>
  ({
    _id: id,
    id,
    role,
    company_name: "Northline Logistics",
    location: "Ottawa",
    compensation,
  }) as JobsResponse;

/** No "volunteer" in the title: the pay line is the only thing that says so. */
const UNPAID = listing("j-unpaid", "Community Greeter", {
  currency: "CAD",
  basis: "volunteer",
});
const PAID = listing("j-paid", "Shuttle Driver", {
  currency: "CAD",
  basis: "hourly",
  min: 22,
  max: 26,
});
const UNSTATED = listing("j-unstated", "Night Porter", undefined);

describe("the latest and recommended jobs strip", () => {
  const cardFor = async (role: string) => {
    const heading = await screen.findByRole("heading", { name: role });
    const card = heading.closest("article");
    if (!card) throw new Error(`no card for ${role}`);
    return within(card);
  };

  it("says an unpaid role is unpaid, not that it pays Competitive", async () => {
    mockedRecommended.mockResolvedValue([UNPAID, PAID, UNSTATED]);
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <RecommendedJobs />
      </SWRConfig>,
    );

    const unpaid = await cardFor("Community Greeter");
    expect(unpaid.getByText("Volunteer, unpaid")).toBeInTheDocument();
    expect(unpaid.queryByText("Competitive")).not.toBeInTheDocument();

    expect(
      (await cardFor("Shuttle Driver")).getByText("$22 to $26/hour"),
    ).toBeInTheDocument();
    // The fallback is left for the one listing it is true of.
    expect(
      (await cardFor("Night Porter")).getByText("Competitive"),
    ).toBeInTheDocument();
  });
});

describe("the find-jobs results", () => {
  const asJob = (job: JobsResponse): Job =>
    ({
      ...job,
      summary: `About the ${job.role} role.`,
      responsibilities: [],
      qualifications: [],
      tags: [],
    }) as unknown as Job;

  it("names an unpaid role as unpaid where it used to print nothing", () => {
    render(
      <JobResultsList
        jobs={[asJob(UNPAID), asJob(PAID), asJob(UNSTATED)]}
        isLoading={false}
        isError={false}
      />,
    );

    const cards = screen.getAllByRole("listitem");
    expect(within(cards[0]).getByText("Volunteer, unpaid")).toBeInTheDocument();
    expect(
      within(cards[1]).getByText("$22 CAD to $26 CAD hourly"),
    ).toBeInTheDocument();
    // Pay that is not stated is still left out, never invented.
    expect(within(cards[2]).queryByText(/volunteer|\$/i)).not.toBeInTheDocument();
  });
});

describe("the saved jobs page", () => {
  it("says an unpaid role is unpaid, not that it pays Competitive", () => {
    mockedSaved.mockReturnValue({
      savedJobs: [UNPAID, PAID, UNSTATED],
      isLoading: false,
      removeSavedJob: jest.fn(),
    } as unknown as ReturnType<typeof useSavedJobs>);
    render(<SavedJobsPage />);

    // The page renders a table for wide screens and cards for narrow ones,
    // so every pay line is in the document twice.
    expect(screen.getAllByText("Volunteer, unpaid")).toHaveLength(2);
    expect(screen.getAllByText("$22 to $26/hour")).toHaveLength(2);
    expect(screen.getAllByText("Competitive")).toHaveLength(2);

    const unpaidRow = screen
      .getAllByRole("row")
      .find((row) => within(row).queryByText("Community Greeter"));
    if (!unpaidRow) throw new Error("no table row for the unpaid role");
    expect(within(unpaidRow).getByText("Volunteer, unpaid")).toBeInTheDocument();
    expect(within(unpaidRow).queryByText("Competitive")).not.toBeInTheDocument();
  });
});
