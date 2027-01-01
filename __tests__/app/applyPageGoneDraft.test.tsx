/**
 * The apply screen clears the draft of a listing that is gone, as an effect.
 *
 * A saved draft for a job that no longer exists keeps offering an apply path
 * that dead-ends, so the screen removes it when it finds the listing gone.
 * That removal is a request to the API. It was written as a call in the body
 * of the component, which made it a side effect of rendering: it was sent
 * while React was still working out what to draw, and sent again every time
 * the notice re-rendered.
 *
 * It belongs in an effect, once for the job. The behaviour is the same as it
 * was: the draft goes when, and only when, a signed-in reader is shown the
 * "no longer available" notice.
 *
 * Once for the job also means once across SWR's retries. A failed job
 * request is retried for as long as the tab stays open, and each retry takes
 * the notice away and brings it back. The last case runs the real hook
 * through two of them.
 */
import { renderToString } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { SWRConfig } from "swr";
import {
  act,
  renderWithIntl as render,
  screen,
} from "@/test-utils/renderWithIntl";
import "@testing-library/jest-dom";
import type { ReactNode } from "react";
import ApplyPage from "@/app/[locale]/jobs/[id]/apply/page";
import { getJobById } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { removeApplicationDraft } from "@/lib/applicationDrafts";
import en from "@/messages/en";
import type { Job } from "@/types/job";

let jobId = "shuttle-driver-abc";
jest.mock("next/navigation", () => ({
  useParams: () => ({ id: jobId }),
}));

jest.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useRouter: () => ({ replace: jest.fn() }),
}));

// The form is a lazy chunk and is not under test.
jest.mock("next/dynamic", () => () => {
  const Form = () => <form aria-label="Application" />;
  return Form;
});

// The navigation reaches for the session and is not under test.
jest.mock("@/components/ui/DashboardNavbar", () => ({
  __esModule: true,
  default: () => <nav aria-label="Site" />,
}));

jest.mock("@/lib/applicationDrafts", () => ({
  removeApplicationDraft: jest.fn(() => Promise.resolve()),
}));

// A fixed state for every case but the last, which sets `realJobHook` and
// runs hooks/useJob.ts itself over a job request that keeps failing.
let jobState: { job: Job | null; isLoading: boolean; isError: boolean };
let realJobHook = false;
jest.mock("@/hooks/useJob", () => {
  const actual =
    jest.requireActual<typeof import("@/hooks/useJob")>("@/hooks/useJob");
  return {
    useJob: (id: string) => (realJobHook ? actual.useJob(id) : jobState),
  };
});
jest.mock("@/lib/api", () => ({ getJobById: jest.fn() }));

let profileState: { userProfile: { id: string } | null; isLoading: boolean };
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => profileState,
}));

const mockRemoveDraft = removeApplicationDraft as jest.MockedFunction<
  typeof removeApplicationDraft
>;
const mockGetJobById = getJobById as jest.MockedFunction<typeof getJobById>;

const JOB: Job = {
  id: "shuttle-driver-abc",
  role: "Shuttle Driver",
  company_name: "Northline Logistics",
  company_logo: "",
  location: "Ottawa, ON",
  tags: [],
  summary: "Drive the scheduled shuttle route.",
  responsibilities: [],
  qualifications: [],
};

const SIGNED_IN = { userProfile: { id: "user-1" }, isLoading: false };
const GONE = { job: null, isLoading: false, isError: true };

beforeEach(() => {
  jest.clearAllMocks();
  jobId = "shuttle-driver-abc";
  profileState = SIGNED_IN;
  jobState = GONE;
  realJobHook = false;
});

describe("the apply screen, for a listing that is gone", () => {
  it("removes that job's draft and shows the notice", () => {
    render(<ApplyPage />);

    expect(
      screen.getByRole("heading", { name: "This job is no longer available" }),
    ).toBeInTheDocument();
    expect(mockRemoveDraft).toHaveBeenCalledTimes(1);
    expect(mockRemoveDraft).toHaveBeenCalledWith("shuttle-driver-abc");
  });

  it("removes it once, however many times the notice is drawn again", () => {
    const { rerender } = render(<ApplyPage />);

    rerender(<ApplyPage />);
    rerender(<ApplyPage />);

    expect(mockRemoveDraft).toHaveBeenCalledTimes(1);
  });

  it("sends nothing while rendering", () => {
    // A render to a string runs the component and no effect. Anything sent
    // here was sent from the body of the component.
    const html = renderToString(
      <NextIntlClientProvider
        locale="en"
        messages={en}
        timeZone="America/Toronto"
      >
        <ApplyPage />
      </NextIntlClientProvider>,
    );

    expect(html).toContain("This job is no longer available");
    expect(mockRemoveDraft).not.toHaveBeenCalled();
  });

  it("removes the next job's draft when the address changes to another gone listing", () => {
    const { rerender } = render(<ApplyPage />);

    jobId = "line-cook-xyz";
    rerender(<ApplyPage />);

    expect(mockRemoveDraft).toHaveBeenCalledTimes(2);
    expect(mockRemoveDraft).toHaveBeenLastCalledWith("line-cook-xyz");
  });
});

describe("the apply screen, while the failed job request is retried", () => {
  let random: jest.SpyInstance<number, []>;

  beforeEach(() => {
    jest.useFakeTimers();
    // SWR spaces its retries by a random factor. Pinned, the first comes
    // 10 seconds after the failure and the second 20 seconds after that.
    random = jest.spyOn(Math, "random").mockReturnValue(0.5);
  });

  afterEach(() => {
    random.mockRestore();
    jest.useRealTimers();
  });

  it("removes the draft once, not once a retry", async () => {
    realJobHook = true;
    mockGetJobById.mockRejectedValue(new ApiError(404, "Job not found"));

    render(
      // The app's own settings (components/providers/SWRProvider.tsx), over
      // a cache of this test's own.
      <SWRConfig
        value={{
          provider: () => new Map(),
          revalidateOnFocus: false,
          dedupingInterval: 15_000,
        }}
      >
        <ApplyPage />
      </SWRConfig>,
    );

    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
    expect(
      screen.getByRole("heading", { name: "This job is no longer available" }),
    ).toBeInTheDocument();
    expect(mockGetJobById).toHaveBeenCalledTimes(1);
    expect(mockRemoveDraft).toHaveBeenCalledTimes(1);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(10_000);
    });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(20_000);
    });

    // Asked for the job three times by now, and told three times it is gone.
    expect(mockGetJobById).toHaveBeenCalledTimes(3);
    expect(
      screen.getByRole("heading", { name: "This job is no longer available" }),
    ).toBeInTheDocument();
    expect(mockRemoveDraft).toHaveBeenCalledTimes(1);
    expect(mockRemoveDraft).toHaveBeenCalledWith("shuttle-driver-abc");
  });
});

describe("the apply screen, when the listing is not known to be gone", () => {
  it("keeps the draft while the listing is still loading", () => {
    jobState = { job: null, isLoading: true, isError: false };
    render(<ApplyPage />);

    expect(mockRemoveDraft).not.toHaveBeenCalled();
  });

  it("keeps the draft while the session is still loading, error or not", () => {
    profileState = { userProfile: null, isLoading: true };
    render(<ApplyPage />);

    expect(mockRemoveDraft).not.toHaveBeenCalled();
  });

  it("keeps the draft for a signed-out visitor, who is sent to sign in", () => {
    profileState = { userProfile: null, isLoading: false };
    render(<ApplyPage />);

    expect(screen.getByText("Taking you to sign in...")).toBeInTheDocument();
    expect(mockRemoveDraft).not.toHaveBeenCalled();
  });

  it("keeps the draft when the listing loaded", () => {
    jobState = { job: JOB, isLoading: false, isError: false };
    render(<ApplyPage />);

    expect(screen.getByRole("form", { name: "Application" })).toBeInTheDocument();
    expect(mockRemoveDraft).not.toHaveBeenCalled();
  });

  it("keeps the draft when a refresh failed but the listing is still in hand", () => {
    jobState = { job: JOB, isLoading: false, isError: true };
    render(<ApplyPage />);

    expect(mockRemoveDraft).not.toHaveBeenCalled();
  });
});
