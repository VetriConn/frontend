/**
 * The apply screen, rendered in each of its states.
 *
 * __tests__/app/mainLandmark.test.ts reads the source and is satisfied by
 * one <main id="main-content"> anywhere in the screen's import tree. This
 * screen returns from six places (redirecting to sign-in, an employer's own
 * application site, loading, a listing that is gone, nothing to show, and
 * the form), and a landmark in one of them says nothing about the other
 * five. It had none in any of them, so "Skip to main content" went nowhere
 * and a keyboard user walked the whole navigation before reaching the form.
 *
 * So each state is rendered and checked for the landmark, with the
 * navigation outside it: a landmark that wraps the navigation is a skip
 * link that skips nothing.
 */
import { renderWithIntl as render, screen } from "@/test-utils/renderWithIntl";
import "@testing-library/jest-dom";
import type { ReactNode } from "react";
import ApplyPage from "@/app/[locale]/jobs/[id]/apply/page";
import type { Job } from "@/types/job";

jest.mock("next/navigation", () => ({
  useParams: () => ({ id: "shuttle-driver-abc" }),
}));

jest.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useRouter: () => ({ replace: jest.fn() }),
}));

// The form is a lazy chunk and is not under test; its stand-in is enough to
// show which state was drawn.
jest.mock("next/dynamic", () => () => {
  const Form = () => <form aria-label="Application" />;
  return Form;
});

// The navigation reaches for the session. Its stand-in is a landmark of its
// own kind, so a <main> that swallowed it would show.
jest.mock("@/components/ui/DashboardNavbar", () => ({
  __esModule: true,
  default: () => <nav aria-label="Site" />,
}));

jest.mock("@/lib/applicationDrafts", () => ({
  removeApplicationDraft: jest.fn(() => Promise.resolve()),
}));

let jobState: { job: Job | null; isLoading: boolean; isError: boolean };
jest.mock("@/hooks/useJob", () => ({
  useJob: () => jobState,
}));

let profileState: { userProfile: { id: string } | null; isLoading: boolean };
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => profileState,
}));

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

/** The one <main> on the screen, checked to be the skip link's target. */
function landmark(): HTMLElement {
  const main = screen.getByRole("main");
  expect(main).toHaveAttribute("id", "main-content");
  // The navigation is beside the landmark, never inside it.
  const navigation = screen.getByRole("navigation", { name: "Site" });
  expect(main).not.toContainElement(navigation);
  // The navigation is a sticky bar. Following the skip link scrolls the
  // landmark to the top of the window, so it needs the same margin every
  // other landmark under a sticky bar has, or its first line lands beneath
  // the bar.
  expect(main).toHaveClass("scroll-mt-24");
  return main;
}

beforeEach(() => {
  profileState = SIGNED_IN;
  jobState = { job: JOB, isLoading: false, isError: false };
});

describe("the apply screen's landmark", () => {
  it("holds the notice while a signed-out visitor is sent to sign in", () => {
    profileState = { userProfile: null, isLoading: false };
    render(<ApplyPage />);

    expect(landmark()).toHaveTextContent("Taking you to sign in");
  });

  it("holds the hand-off to an employer's own application site", () => {
    jobState = {
      job: {
        ...JOB,
        source: "scraped",
        external_url: "https://jobs.example.com/shuttle-driver",
      },
      isLoading: false,
      isError: false,
    };
    render(<ApplyPage />);

    const main = landmark();
    expect(main).toContainElement(
      screen.getByRole("heading", { name: "Apply on the employer's website" }),
    );
  });

  it("holds the placeholder while the listing loads", () => {
    jobState = { job: null, isLoading: true, isError: false };
    render(<ApplyPage />);

    expect(landmark().querySelector(".animate-shimmer")).not.toBeNull();
  });

  it("holds the notice for a listing that is gone", () => {
    jobState = { job: null, isLoading: false, isError: true };
    render(<ApplyPage />);

    const main = landmark();
    expect(main).toContainElement(
      screen.getByRole("heading", { name: "This job is no longer available" }),
    );
  });

  it("is there even when there is nothing to show", () => {
    jobState = { job: null, isLoading: false, isError: false };
    render(<ApplyPage />);

    expect(landmark()).toBeEmptyDOMElement();
  });

  it("holds the form", () => {
    render(<ApplyPage />);

    expect(landmark()).toContainElement(
      screen.getByRole("form", { name: "Application" }),
    );
  });

  it("is there in French too", () => {
    jobState = { job: null, isLoading: false, isError: true };
    render(<ApplyPage />, { locale: "fr" });

    expect(landmark()).toContainElement(screen.getByRole("heading"));
  });
});
