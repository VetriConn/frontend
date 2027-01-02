/**
 * The job seeker's dashboard screens, and the shared controls on them, read
 * in French.
 */
import type { ReactElement } from "react";
import { renderWithIntl, screen } from "@/test-utils/renderWithIntl";
import { ToasterProvider } from "@/components/ui/Toaster";
import FindJobsDashboard from "@/components/pages/dashboard/FindJobsDashboard";
import FindJobsPage from "@/app/(unlocalized)/dashboard/find-jobs/page";
import SavedJobsPage from "@/app/(unlocalized)/dashboard/saved-jobs/page";
import SavedSearchesPage from "@/app/(unlocalized)/dashboard/saved-searches/page";
import AppliedJobsPage from "@/app/(unlocalized)/dashboard/applied-jobs/page";
import DraftsPage from "@/app/(unlocalized)/dashboard/application-drafts/page";
import BillingPage from "@/app/(unlocalized)/dashboard/billing/page";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { PhoneField } from "@/components/ui/PhoneField";

let pathname = "/dashboard/saved-searches";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => pathname,
}));
jest.mock("next/dynamic", () => () => () => null);
jest.mock("@/components/auth/AuthGuard", () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({
    userProfile: { id: "me", full_name: "Adele Wisdom" },
    profileCompletion: { percentage: 100, completed: 1, total: 1 },
    isLoading: false,
  }),
}));
jest.mock("@/hooks/useJobs", () => ({
  useJobs: () => ({
    jobs: [],
    isLoading: false,
    isError: false,
    isRefreshing: false,
    mutate: jest.fn(),
    total: 0,
    totalPages: 0,
    searchingMore: false,
  }),
}));
jest.mock("@/hooks/useSavedJobs", () => ({
  useSavedJobs: () => ({
    savedJobs: [],
    isLoading: false,
    removeSavedJob: jest.fn(),
  }),
}));
jest.mock("@/hooks/useSavedSearches", () => {
  const actual = jest.requireActual("@/hooks/useSavedSearches");
  const searches = [
    {
      id: "1",
      name: "in ON · full-time",
      filters: { location: "ON", jobType: "full-time" },
      alertEnabled: false,
      createdAt: "2026-05-04T12:00:00Z",
    },
  ];
  return {
    ...actual,
    useSavedSearches: () => ({
      searches,
      isLoaded: true,
      addSearch: jest.fn(),
      hasSearch: () => false,
      removeSearch: jest.fn(),
      toggleAlert: jest.fn(),
      updateLastRun: jest.fn(),
    }),
  };
});
jest.mock("@/hooks/useApplications", () => ({
  useApplications: () => ({
    applications: [],
    isLoaded: true,
    stats: { total: 0, active: 0, interview: 0, offer: 0 },
    addApplication: jest.fn(),
    updateStatus: jest.fn(),
    updateNotes: jest.fn(),
    removeApplication: jest.fn(),
  }),
}));
jest.mock("@/lib/applicationDrafts", () => ({
  listApplicationDrafts: () => Promise.resolve([]),
  removeApplicationDraft: jest.fn(),
  hasApplicationDraft: () => Promise.resolve(false),
}));
jest.mock("swr", () => ({
  __esModule: true,
  default: () => ({ data: [], mutate: jest.fn() }),
  preload: () => Promise.resolve(),
}));

const inFrench = (ui: ReactElement) =>
  renderWithIntl(<ToasterProvider>{ui}</ToasterProvider>, { locale: "fr" });

const heading = (name: string) => screen.getByRole("heading", { name });

it("draws the dashboard home in French", () => {
  inFrench(<FindJobsDashboard />);
  expect(
    screen.getByRole("button", { name: "Trouver des emplois" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Service à la clientèle" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Tous les lieux")).toBeInTheDocument();
  expect(screen.queryByText("Find Your Next Opportunity")).toBeNull();
  expect(screen.queryByText("All locations")).toBeNull();
});

it("draws the job search in French", () => {
  inFrench(<FindJobsPage />);
  expect(heading("Parcourir les emplois")).toBeInTheDocument();
  expect(heading("Filtrer les emplois")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Appliquer les filtres" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Chercher" }),
  ).toBeInTheDocument();
  expect(heading("Aucun emploi trouvé")).toBeInTheDocument();
  expect(screen.queryByText("Apply Filters")).toBeNull();
  expect(screen.queryByText("No jobs found")).toBeNull();
});

it("draws saved jobs in French", () => {
  inFrench(<SavedJobsPage />);
  expect(heading("Emplois enregistrés")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Parcourir les emplois" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("Saved Jobs")).toBeNull();
});

it("words a saved search's stored codes in French", () => {
  inFrench(<SavedSearchesPage />);
  expect(heading("Recherches enregistrées")).toBeInTheDocument();
  expect(heading("Lieu : Ontario · Temps plein")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Lancer la recherche" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("full-time")).toBeNull();
  expect(screen.queryByText("Run Search")).toBeNull();
});

it("draws applied jobs in French", () => {
  inFrench(<AppliedJobsPage />);
  expect(heading("Candidatures envoyées")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Consigner une candidature" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("No applications yet")).toBeNull();
});

it("draws application drafts in French", async () => {
  inFrench(<DraftsPage />);
  expect(
    await screen.findByRole("heading", { name: "Brouillons de candidature" }),
  ).toBeInTheDocument();
  expect(heading("Aucun brouillon de candidature")).toBeInTheDocument();
  expect(screen.queryByText("Application Drafts")).toBeNull();
});

it("draws billing in French", () => {
  inFrench(<BillingPage />);
  expect(heading("Facturation")).toBeInTheDocument();
  expect(screen.queryByText("Billing is coming soon")).toBeNull();
});

it("translates every crumb", () => {
  pathname = "/dashboard/applications/0123456789abcdef01234567";
  inFrench(<Breadcrumbs />);
  expect(
    screen.getByRole("navigation", { name: "Fil d'Ariane" }),
  ).toHaveTextContent(/Tableau de bord.*Candidatures reçues.*Détails/);
});

it("words the phone field and its error code in French", () => {
  inFrench(
    <PhoneField
      label="Téléphone"
      name="phone"
      value=""
      onChange={() => {}}
      error="phoneRequired"
      required
    />,
  );
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Le numéro de téléphone est obligatoire",
  );
  expect(
    screen.getByRole("button", { name: "Téléphone : pays" }),
  ).toBeInTheDocument();
  expect(screen.getByText("(obligatoire)")).toBeInTheDocument();
});
