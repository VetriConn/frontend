/**
 * The main postings screens in French, against the shipped catalogue: the
 * builder, its review step, the postings list and drafts.
 */
import userEvent from "@testing-library/user-event";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import CreateJobPosting from "@/components/pages/dashboard/postings/CreateJobPosting";
import { StepReview } from "@/components/pages/dashboard/postings/steps";
import { StepHiring } from "@/components/pages/dashboard/postings/HiringStep";
import { INITIAL_FORM_DATA } from "@/components/pages/dashboard/postings/jobForm";
import ManageJobsPage from "@/app/(unlocalized)/dashboard/postings/page";
import ManageDraftsPage from "@/app/(unlocalized)/dashboard/drafts/page";
import { useMyCompanies } from "@/hooks/useCompanies";
import useSWR from "swr";

class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(global as unknown as { ResizeObserver: unknown }).ResizeObserver =
  NoopResizeObserver;

jest.mock("swr", () => ({
  __esModule: true,
  default: jest.fn(),
  mutate: jest.fn(),
}));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("@/components/auth/AuthGuard", () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: { id: "u1", full_name: "Dana" } }),
}));
jest.mock("@/hooks/useCompanies", () => ({ useMyCompanies: jest.fn() }));

const posting = {
  _id: "j1",
  role: "Crossing Guard",
  location: "Ottawa, ON",
  status: "published",
  moderation_status: "approved",
  application_count: 2,
  createdAt: "2027-01-05T15:00:00.000Z",
  updatedAt: "2027-01-05T15:00:00.000Z",
};

const withJobs = (jobs: object[]) =>
  (useSWR as unknown as jest.Mock).mockReturnValue({
    data: jobs,
    isLoading: false,
    error: undefined,
    mutate: jest.fn(),
  });

beforeEach(() => {
  (useMyCompanies as jest.Mock).mockReturnValue({
    approvedCompanies: [],
    pendingCompany: null,
    isLoading: false,
  });
});

const absent = (...phrases: RegExp[]) => {
  for (const phrase of phrases) {
    expect(document.body.textContent).not.toMatch(phrase);
  }
};

it("shows the quick post builder in French", async () => {
  renderWithIntl(<CreateJobPosting />, { locale: "fr" });

  expect(
    screen.getByRole("heading", { level: 1, name: "Publier une offre" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Enregistrer le brouillon" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText(/Titre du poste/)).toBeInTheDocument();
  expect(screen.getByText("Étape 1 sur 2")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Continuer" }));
  expect(
    screen.getByText("Le titre du poste est obligatoire"),
  ).toBeInTheDocument();

  absent(
    /Post a Job/,
    /Save as Draft/,
    /Job Title/,
    /Continue\b/,
    /is required/,
    /No company on your account/,
    /The essentials/,
  );
});

it("lets the footer wrap, so the French buttons stay on a phone", () => {
  // jsdom has no layout: this pins the classes. Measured at 320 to 412px,
  // where the unwrapped row pushed Continuer off the screen.
  renderWithIntl(<CreateJobPosting />, { locale: "fr" });
  const pair = screen.getByRole("button", { name: "Continuer" })
    .parentElement as HTMLElement;
  expect(pair).toHaveClass("flex-wrap", "ml-auto");
  expect(pair.parentElement).toHaveClass("flex-wrap");
});

it("shows the review step in French", () => {
  renderWithIntl(
    <StepReview
      formData={{
        ...INITIAL_FORM_DATA,
        job_category: "security",
        job_type: "part-time",
        payment_type: "volunteer",
      }}
    />,
    { locale: "fr" },
  );

  expect(
    screen.getByRole("heading", { name: "Vérifiez votre offre" }),
  ).toBeInTheDocument();
  expect(screen.getAllByText("Bénévolat, non rémunéré").length).toBeGreaterThan(
    0,
  );
  expect(screen.getAllByText("Sécurité").length).toBeGreaterThan(0);
  absent(/Review Your Posting/, /Summary/, /Not specified/, /Volunteer/);
});

it("shows the hiring step in French and stores yes and no unchanged", async () => {
  const setQuestions = jest.fn();
  renderWithIntl(
    <StepHiring
      questions={[{ id: "q1", question: "", type: "yes_no" }]}
      faqs={[]}
      stages={[]}
      setQuestions={setQuestions}
      setFaqs={jest.fn()}
      setStages={jest.fn()}
    />,
    { locale: "fr" },
  );

  expect(
    screen.getByRole("heading", { name: "Présélection et embauche" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "oui" }));
  expect(setQuestions).toHaveBeenCalledWith([
    expect.objectContaining({ preferred_answers: ["yes"] }),
  ]);
  absent(/Screening/, /Add stage/, /Preferred answer/);
});

it("shows the postings list in French", () => {
  withJobs([posting]);
  renderWithIntl(<ManageJobsPage />, { locale: "fr" });

  expect(
    screen.getByRole("heading", { name: "Mes offres" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Vous avez 1 offre.")).toBeInTheDocument();
  expect(screen.getByText("Publiée")).toBeInTheDocument();
  expect(screen.getByText("5 janv. 2027")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Actions pour Crossing Guard" }),
  ).toBeInTheDocument();
  absent(/My Postings/, /Date Posted/, /Published/, /Post a Job/);
});

it("shows drafts in French", () => {
  withJobs([{ ...posting, status: "draft" }]);
  renderWithIntl(<ManageDraftsPage />, { locale: "fr" });

  expect(
    screen.getByRole("heading", { name: "Brouillons" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Mis à jour le 5 janv. 2027")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Nouveau brouillon" }),
  ).toBeInTheDocument();
  absent(/New Draft/, /Updated/);
});
