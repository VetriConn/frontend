/** The content screens of the console, as a French-speaking admin reads them. */
import { SWRConfig } from "swr";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import type { ReactElement } from "react";
import { renderWithIntl, screen } from "@/test-utils/renderWithIntl";
import EventsManager from "@/components/pages/admin/EventsManager";
import EventFormDialog from "@/components/pages/admin/EventFormDialog";
import NewsManager from "@/components/pages/admin/NewsManager";
import AdminTelemetry from "@/components/pages/admin/AdminTelemetry";
import SupportTickets from "@/components/pages/admin/SupportTickets";
import AdminNotifications from "@/components/pages/admin/AdminNotifications";
import AdminSettingsPage from "@/components/pages/admin/AdminSettingsPage";

const setLanguage = jest.fn().mockResolvedValue(undefined);
jest.mock("@/hooks/useLanguage", () => ({
  useLanguage: () => ({ locale: "fr", setLanguage }),
}));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({
    userProfile: { id: "admin-1", role: "admin", is_super_admin: true },
    mutateProfile: jest.fn(),
  }),
}));
jest.mock("@/hooks/useAdminEvents", () => ({
  useAdminEvents: () => ({
    events: [
      {
        _id: "evt_1",
        title: "Veterans career fair",
        category: "career-fair",
        format: "virtual",
        status: "draft",
        starts_at: "2027-07-15T22:00:00.000Z",
        ends_at: "2027-07-16T01:00:00.000Z",
        timezone: "America/Toronto",
      },
    ],
    pagination: undefined,
    isLoading: false,
    isError: false,
    refreshRow: jest.fn(),
    reload: jest.fn(),
  }),
}));
jest.mock("@/hooks/useAdminNews", () => ({
  useAdminNews: () => ({
    news: [],
    pagination: undefined,
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
}));
jest.mock("@/hooks/useAdminSupport", () => ({
  useAdminSupportTickets: () => ({
    tickets: [
      {
        id: "ticket-1",
        reference: "VC-1001",
        subject: "Cannot upload",
        submitter: { id: "u", name: "Dana", email: "dana@example.com" },
        type: "bug_report",
        priority: "high",
        status: "in_progress",
        assignedTo: null,
        createdAt: "2026-12-20T12:00:00.000Z",
        responses: [],
      },
    ],
    pagination: undefined,
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  claimAdminTicket: jest.fn(),
  resolveAdminTicket: jest.fn(),
}));
jest.mock("@/hooks/useAdminNotifications", () => ({
  useAdminNotifications: () => ({
    notifications: [],
    isLoading: false,
    mutate: jest.fn(),
  }),
}));
jest.mock("@/hooks/useAdminSettings", () => {
  // One object across renders, as SWR gives: the page reseeds when it changes.
  const result = {
    settings: {
      first_name: "Morgan",
      last_name: "Lee",
      email: "morgan@example.com",
      admin_role: "moderator",
      two_factor_enabled: false,
      created_at: "2026-03-05T12:00:00.000Z",
    },
    isLoading: false,
    mutate: jest.fn(),
  };
  return {
    useAdminSettings: () => result,
    updateAdminProfile: jest.fn(),
    updateAdminPassword: jest.fn(),
  };
});
jest.mock("@/lib/api/admin", () => ({
  adminListOwnSessions: jest.fn().mockResolvedValue([]),
  adminRevokeOwnSession: jest.fn(),
}));
jest.mock("@/lib/api/telemetry", () => ({
  adminGetTrafficSummary: jest.fn().mockResolvedValue({
    requests: {
      total: 4,
      by_auth_state: [{ key: "authenticated", count: 1 }],
      unique_visitors_by_auth_state: [],
      by_role: [],
      by_client: [{ key: "mobile", count: 4 }],
      by_origin: [],
      by_country: [],
      top_routes: [],
      daily: [],
    },
    visits: { total: 0, daily: [] },
  }),
}));

const show = (ui: ReactElement) =>
  renderWithIntl(
    <SWRConfig value={{ provider: () => new Map() }}>{ui}</SWRConfig>,
    { locale: "fr" },
  );

const heading = (name: string) => screen.getByRole("heading", { name });
const absent = (...texts: string[]) => {
  for (const text of texts) {
    expect(screen.queryByText(text)).not.toBeInTheDocument();
  }
};

describe("admin content screens in French", () => {
  it("events", () => {
    show(<EventsManager />);
    expect(heading("Activités")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nouvelle activité" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Brouillons" })).toBeInTheDocument();
    expect(screen.getByText("brouillon")).toBeInTheDocument();
    expect(screen.getByText("En ligne")).toBeInTheDocument();
    expect(screen.getAllByText("Salon de l'emploi").length).toBeGreaterThan(0);
    absent("Events", "New event", "Draft", "draft", "Career fair", "Category");
  });

  it("event form", () => {
    show(
      <EventFormDialog
        open
        event={null}
        onClose={jest.fn()}
        onSaved={jest.fn()}
        onReloaded={jest.fn()}
      />,
    );
    expect(heading("Nouvelle activité")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Créer l'activité" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Fuseau horaire")).toBeInTheDocument();
    expect(screen.getByText("Lien pour participer")).toBeInTheDocument();
    absent("New event", "Create event", "Time zone", "Join link", "Links");
  });

  it("news", () => {
    show(<NewsManager />);
    expect(heading("Actualités")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Récupérer les manchettes" }),
    ).toBeInTheDocument();
    expect(heading("Aucune manchette pour l'instant")).toBeInTheDocument();
    absent("News", "Fetch headlines now", "No headlines yet", "Headline");
  });

  it("traffic", async () => {
    show(<AdminTelemetry />);
    expect(heading("Achalandage")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Qui fait les appels" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Les 7 derniers jours")).toBeInTheDocument();
    expect(screen.getByText("connecté")).toBeInTheDocument();
    expect(screen.getByText("appareil mobile")).toBeInTheDocument();
    absent("Traffic", "Who is calling", "Last 7 days", "authenticated");
  });

  it("support tickets", () => {
    show(<SupportTickets />);
    expect(heading("Demandes de soutien")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Les miennes" })).toBeInTheDocument();
    expect(screen.getByText("Signalement de bogue")).toBeInTheDocument();
    expect(screen.getByText("Élevée")).toBeInTheDocument();
    expect(screen.getByText("Non attribuée")).toBeInTheDocument();
    absent("Support Tickets", "Bug Report", "High", "Unassigned", "Filter:");
  });

  it("notifications", () => {
    show(<AdminNotifications />);
    expect(heading("Vous êtes à jour")).toBeInTheDocument();
    expect(screen.getByText("Suivez l'activité de la plateforme")).toBeVisible();
    absent("You're all caught up", "Stay updated on platform activity");
  });

  it("settings, with the language section after the account", async () => {
    const user = userEvent.setup();
    show(<AdminSettingsPage />);
    expect(heading("Mon profil d'administration")).toBeInTheDocument();
    const sections = screen
      .getAllByRole("heading", { level: 2 })
      .map((node) => node.textContent);
    const account = sections.indexOf("Renseignements sur le compte");
    expect(account).toBeGreaterThan(-1);
    expect(sections[account + 1]).toBe("Langue");
    expect(screen.getByRole("group", { name: "Langue" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Français" })).toBeChecked();
    expect(screen.getAllByText("Modérateur").length).toBeGreaterThan(0);
    expect(
      await screen.findByText("Aucune autre session active."),
    ).toBeInTheDocument();
    absent("My Admin Profile", "Account Information", "Security", "Not set");

    await user.click(screen.getByRole("radio", { name: "English" }));
    expect(setLanguage).toHaveBeenCalledWith("en");
  });
});
