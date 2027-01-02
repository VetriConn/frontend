/**
 * The Reports stat tiles, when the counts are not known.
 *
 * The API leaves a target type with no open reports out of its table, and
 * the hook used to answer an empty table and a total of 0 before anything
 * had arrived. So the screen could not tell "nothing reported" from "not
 * loaded", and printed "Open reports 0, On jobs 0, On companies 0, On
 * members 0" while the request was in flight and again when it failed: four
 * facts about a queue nobody had been shown. A count the console does not
 * have is a dash, as on every other console screen.
 *
 * The real hook runs here over a mocked API, because the defect was in what
 * the hook handed the screen.
 */

import {
  renderWithIntl as render,
  screen,
  waitFor,
  within,
} from "@/test-utils/renderWithIntl";
import "@testing-library/jest-dom";
import React from "react";
import { SWRConfig } from "swr";
import ReportsQueue from "@/components/pages/admin/ReportsQueue";
import { adminListReports, adminReportCounts } from "@/lib/api/admin";

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({
    userProfile: { role: "admin", is_super_admin: true, admin_role: "super_admin" },
  }),
}));

jest.mock("@/lib/api/admin", () => ({
  __esModule: true,
  adminListReports: jest.fn(),
  adminReportCounts: jest.fn(),
  adminResolveReport: jest.fn(),
  adminRemoveCompanyMember: jest.fn(),
}));

const mockedList = adminListReports as jest.MockedFunction<
  typeof adminListReports
>;
const mockedCounts = adminReportCounts as jest.MockedFunction<
  typeof adminReportCounts
>;

/** A fresh SWR cache per test, and no retry to wait out after a failure. */
const renderQueue = () =>
  render(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      <ReportsQueue />
    </SWRConfig>,
  );

const TILES = ["Open reports", "On jobs", "On companies", "On members"];

/** The tile whose label is `label`, as the element holding label and value. */
const tile = (label: string) => {
  const box = screen.getByText(label).parentElement;
  if (!box) throw new Error(`no tile for ${label}`);
  return within(box);
};

const expectDashes = () => {
  for (const label of TILES) {
    expect(tile(label).getByText("-")).toBeInTheDocument();
    expect(tile(label).queryByText("0")).not.toBeInTheDocument();
  }
};

beforeEach(() => {
  mockedList.mockReset();
  mockedCounts.mockReset();
  mockedList.mockResolvedValue({ reports: [] });
});

describe("Reports stat tiles", () => {
  it("shows a dash on every tile while the counts load", async () => {
    // Never answers: the screen is still waiting.
    mockedCounts.mockReturnValue(new Promise(() => {}));
    renderQueue();

    await waitFor(() => expect(mockedCounts).toHaveBeenCalled());
    expectDashes();
  });

  it("shows a dash, never 0, when the counts could not be loaded", async () => {
    mockedCounts.mockRejectedValue(new Error("Failed to load counts"));
    renderQueue();

    await waitFor(() => expect(mockedCounts).toHaveBeenCalled());
    // Let the rejection settle before reading the tiles.
    await screen.findByText("No open reports");
    expectDashes();
  });

  it("counts each type once the table has arrived", async () => {
    mockedCounts.mockResolvedValue({
      counts: { job: 4, company: 2, company_member: 1 },
      total: 7,
    });
    renderQueue();

    expect(await tile("Open reports").findByText("7")).toBeInTheDocument();
    expect(tile("On jobs").getByText("4")).toBeInTheDocument();
    expect(tile("On companies").getByText("2")).toBeInTheDocument();
    expect(tile("On members").getByText("1")).toBeInTheDocument();
  });

  it("says 0 for a type the arrived table leaves out", async () => {
    // Only jobs have open reports, so the API sends no other key.
    mockedCounts.mockResolvedValue({ counts: { job: 3 }, total: 3 });
    renderQueue();

    expect(await tile("On jobs").findByText("3")).toBeInTheDocument();
    expect(tile("On companies").getByText("0")).toBeInTheDocument();
    expect(tile("On members").getByText("0")).toBeInTheDocument();
  });

  it("says 0 everywhere when the queue really is empty", async () => {
    mockedCounts.mockResolvedValue({ counts: {}, total: 0 });
    renderQueue();

    for (const label of TILES) {
      expect(await tile(label).findByText("0")).toBeInTheDocument();
    }
  });

  it("puts the open total on the Open tab only when there is one", async () => {
    mockedCounts.mockResolvedValue({ counts: { job: 3 }, total: 3 });
    const { unmount } = renderQueue();

    const openTab = () => screen.getByRole("tab", { name: /^open/i });
    await waitFor(() => expect(openTab()).toHaveTextContent("Open3"));
    unmount();

    mockedCounts.mockReturnValue(new Promise(() => {}));
    renderQueue();
    await waitFor(() => expect(mockedCounts).toHaveBeenCalledTimes(2));
    expect(openTab()).toHaveTextContent(/^Open$/);
  });
});
