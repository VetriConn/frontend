/** The company screens read their words from the catalogue, in French too. */
import React from "react";
import { renderWithIntl, screen } from "@/test-utils/renderWithIntl";
import AcceptCompanyInvite from "@/components/pages/companies/AcceptCompanyInvite";
import CompanyApplicationForm from "@/components/pages/companies/CompanyApplicationForm";
import CompanyProfile from "@/components/pages/companies/CompanyProfile";
import CompanyWorkspace from "@/components/pages/companies/CompanyWorkspace";
import MyCompanies from "@/components/pages/companies/MyCompanies";
import type { Company } from "@/lib/api";

const company = {
  _id: "c1",
  owner_id: "u1",
  name: "Northline",
  status: "approved",
  industry: "healthcare",
  size: "11-50",
  createdAt: "2027-01-05T12:00:00.000Z",
  members: [{ user_id: "u1", role: "owner", status: "active" }],
} as unknown as Company;

const job = {
  _id: "j1",
  role: "Dispatcher",
  status: "draft",
  job_type: "full-time",
  createdAt: "2027-01-05T12:00:00.000Z",
};

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams("token=abc"),
}));

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: { id: "u1" }, isLoading: false }),
}));

jest.mock("@/hooks/useCompanies", () => ({
  useMyCompanies: () => ({
    companies: [company],
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useCompany: () => ({
    company,
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useCompanyJobs: () => ({ jobs: [job], isLoading: false }),
  usePublicCompanyJobs: () => ({
    jobs: [job],
    total: 1,
    hasMore: false,
    loadMore: jest.fn(),
    isLoadingMore: false,
    isLoading: false,
  }),
}));

const french = (ui: React.ReactElement) => renderWithIntl(ui, { locale: "fr" });
const heading = (name: string) => screen.getByRole("heading", { name });

const noEnglish = (...phrases: string[]) => {
  for (const phrase of phrases) {
    expect(document.body.textContent).not.toContain(phrase);
  }
};

describe("company screens in French", () => {
  it("draws the application form", () => {
    french(<CompanyApplicationForm />);
    expect(heading("Demander une page d'entreprise")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Soumettre pour examen" }),
    ).toBeInTheDocument();
    noEnglish("Company name", "Business registration", "Submit for review");
  });

  it("draws the list of companies", () => {
    french(<MyCompanies />);
    expect(heading("Entreprises")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Gérer l'entreprise →" }))
      .toBeInTheDocument();
    noEnglish("Approved", "You are the Owner", "Healthcare", "Manage company");
  });

  it("draws the workspace, its editor and the hiring team", () => {
    french(<CompanyWorkspace companyId="c1" />);
    expect(heading("Profil de l'entreprise")).toBeInTheDocument();
    expect(heading("Équipe de recrutement")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Inviter un collègue" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Brouillon")).toBeInTheDocument();
    noEnglish("Hiring team", "Change logo", "Save changes", "Draft", "Owner");
  });

  it("draws the profile, with the vocabularies and dates in French", () => {
    french(<CompanyProfile companyId="c1" />);
    expect(heading("Postes à pourvoir")).toBeInTheDocument();
    expect(heading("Aperçu")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voir 1 poste à pourvoir" }))
      .toBeInTheDocument();
    expect(screen.getByText("Temps plein")).toBeInTheDocument();
    expect(screen.getByText("Publiée le 5 janv. 2027")).toBeInTheDocument();
    noEnglish("Open roles", "Healthcare", "employees", "Full-time", "Posted");
  });

  it("draws the invite page", () => {
    french(<AcceptCompanyInvite />);
    expect(heading("Se joindre à une équipe de recrutement")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Accepter l'invitation" }),
    ).toBeInTheDocument();
    noEnglish("Join a hiring team", "Accept invite", "Not now");
  });
});
