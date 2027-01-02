/**
 * The moderation screens in French: headings and buttons come from the French
 * catalogue and none of the English they used to type is left beside them.
 */

import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import type { ReactElement } from "react";
import { renderWithIntl, screen } from "@/test-utils/renderWithIntl";
import AdminCommunityPostDetail from "@/components/pages/admin/AdminCommunityPostDetail";
import AdminDashboard from "@/components/pages/admin/AdminDashboard";
import AdminJobDetail from "@/components/pages/admin/AdminJobDetail";
import CommunityModeration from "@/components/pages/admin/CommunityModeration";
import CompanyDetail from "@/components/pages/admin/CompanyDetail";
import CompanyReviewQueue from "@/components/pages/admin/CompanyReviewQueue";
import ExternalJobsTable from "@/components/pages/admin/ExternalJobsTable";
import JobsTable from "@/components/pages/admin/JobsTable";
import ReportsQueue from "@/components/pages/admin/ReportsQueue";

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({
    userProfile: {
      role: "admin",
      is_super_admin: true,
      admin_role: "super_admin",
    },
  }),
}));

jest.mock("swr", () => ({
  __esModule: true,
  mutate: jest.fn(),
  default: (key: unknown) => {
    const name = Array.isArray(key) ? key[0] : key;
    return {
      data:
        name === "admin-company"
          ? {
              _id: "c1",
              name: "Northline",
              industry: "technology",
              status: "pending",
              createdAt: "2026-12-01T12:00:00.000Z",
              owner: null,
              members: [],
            }
          : { jobs: [], pagination: undefined },
      isLoading: false,
      mutate: jest.fn(),
    };
  },
}));

jest.mock("@/hooks/useAdminOverview", () => ({
  useAdminOverview: () => ({
    data: {
      stats: {
        jobsPending: 1,
        activeJobs: 2,
        companies: 3,
        users: 4,
        activeJobsThisWeek: 1,
        companiesThisWeek: 0,
        usersThisWeek: 0,
      },
      recentActivity: [],
    },
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
}));

jest.mock("@/hooks/useAdminJobQueue", () => ({
  ...jest.requireActual("@/hooks/useAdminJobQueue"),
  useAdminJobQueue: () => ({
    jobs: [],
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useAdminJobCounts: () => ({ counts: undefined, mutate: jest.fn() }),
  useAdminJob: () => ({
    job: jest.requireActual("@/hooks/useAdminJobQueue").toAdminJob({
      _id: "job-1",
      role: "Soudeur",
      company_name: "Northline",
      job_type: "full-time",
      description: "",
      work_arrangement: "onsite",
      veteran_friendly: true,
      compensation: { currency: "CAD", basis: "volunteer" },
      scam_flags: ["off_platform_contact"],
      createdAt: "2026-12-01T12:00:00.000Z",
    }),
    isLoading: false,
    mutate: jest.fn(),
  }),
}));

jest.mock("@/hooks/useCompanies", () => ({
  useAdminCompanies: () => ({
    companies: [],
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useAdminCompanyCounts: () => ({ counts: undefined, mutate: jest.fn() }),
}));

jest.mock("@/hooks/useAdminReports", () => ({
  useAdminReports: () => ({
    reports: [],
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useReportCounts: () => ({ mutate: jest.fn() }),
}));

jest.mock("@/hooks/useAdminCommunity", () => ({
  useAdminCommunity: () => ({
    posts: [
      {
        id: "p1",
        title: "Bonjour",
        body: "",
        author: "Marie",
        postedAt: "2026-12-01T12:00:00.000Z",
        moderation_status: "flagged",
      },
    ],
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useAdminContentCounts: () => ({ mutate: jest.fn() }),
}));

jest.mock("@/components/pages/admin/ScrapeJobsButton", () => ({
  __esModule: true,
  default: () => null,
}));

const french = (ui: ReactElement) => renderWithIntl(ui, { locale: "fr" });

const heading = (name: string) => screen.getByRole("heading", { name });

const absent = (...english: string[]) => {
  for (const words of english) {
    expect(document.body.textContent).not.toContain(words);
  }
};

it("draws the dashboard in French", () => {
  french(<AdminDashboard />);

  expect(heading("Tableau de bord")).toBeInTheDocument();
  expect(heading("Activité récente")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: /approuver les offres/i }),
  ).toBeInTheDocument();
  absent("Dashboard", "Recent Activity", "Approve Jobs", "this week");
});

it("draws the job queue in French", () => {
  french(<JobsTable />);

  expect(heading("Offres d'emploi")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Externes" })).toBeInTheDocument();
  expect(heading("Aucune offre")).toBeInTheDocument();
  absent("Review job postings", "Pending", "No jobs", "Submitted");
});

it("draws a job under review in French", () => {
  french(<AdminJobDetail jobId="job-1" />);

  expect(
    screen.getByRole("button", { name: "Approuver l'offre" }),
  ).toBeInTheDocument();
  expect(heading("Décision de l'administration")).toBeInTheDocument();
  expect(screen.getByText("Bénévolat, non rémunéré")).toBeInTheDocument();
  expect(screen.getByText("Temps plein")).toBeInTheDocument();
  expect(screen.getByText("Ouvert aux vétérans")).toBeInTheDocument();
  expect(screen.getByText("contact hors plateforme")).toBeInTheDocument();
  absent("Approve Job", "Reject Job", "Admin Decision", "Full-time", "Yes");
});

it("draws the external board in French", () => {
  french(<ExternalJobsTable />);

  expect(heading("Aucune offre externe")).toBeInTheDocument();
  expect(screen.getByRole("searchbox")).toHaveAccessibleName(
    "Chercher des offres externes par poste, entreprise ou lieu",
  );
  absent("No external jobs", "Listings pulled", "Last seen");
});

it("draws the company queue in French", () => {
  french(<CompanyReviewQueue />);

  expect(heading("Entreprises")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Suspendues" })).toBeInTheDocument();
  absent("Companies", "Suspended", "Industry");
});

it("draws a company in French", () => {
  french(<CompanyDetail companyId="c1" />);

  expect(screen.getByRole("button", { name: "Refuser" })).toBeInTheDocument();
  expect(heading("Renseignements soumis")).toBeInTheDocument();
  expect(screen.getAllByText("Non fourni").length).toBeGreaterThan(0);
  absent("Approve", "Submitted details", "Not provided", "pending");
});

it("draws the reports queue in French", () => {
  french(<ReportsQueue />);

  expect(heading("Signalements")).toBeInTheDocument();
  expect(heading("Aucun signalement ouvert")).toBeInTheDocument();
  absent("Reports", "Open reports", "Dismissed");
});

it("draws community moderation in French", async () => {
  const user = userEvent.setup();
  french(<CommunityModeration />);

  expect(heading("Modération de la communauté")).toBeInTheDocument();
  expect(screen.getByText("signalée")).toBeInTheDocument();
  absent("Community Moderation", "Total posts", "flagged");

  await user.click(screen.getByRole("button", { name: /actions/i }));
  expect(
    screen.getByRole("menuitem", { name: "Rétablir" }),
  ).toBeInTheDocument();
});

it("draws a community post in French", () => {
  french(<AdminCommunityPostDetail postId="p1" />);

  expect(
    screen.getByRole("button", { name: "Retirer la publication" }),
  ).toBeInTheDocument();
  expect(heading("Détails")).toBeInTheDocument();
  absent("Remove Post", "Back to community", "Posted");
});
