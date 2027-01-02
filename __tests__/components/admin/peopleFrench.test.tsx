/**
 * The people screens of the console in French: the shell, members, the admin
 * team, the audit log, a support ticket and the invite page, against the real
 * French catalogue. Each asserts the French and that the English it replaced
 * is gone.
 */
import "@testing-library/jest-dom";
import userEvent from "@testing-library/user-event";
import {
  renderWithIntl,
  screen,
  within,
} from "@/test-utils/renderWithIntl";
import AcceptInviteForm from "@/components/pages/admin/AcceptInviteForm";
import AdminSidebar from "@/components/pages/admin/AdminSidebar";
import AdminTeam from "@/components/pages/admin/AdminTeam";
import AdminTopBar from "@/components/pages/admin/AdminTopBar";
import AdminUserDetail from "@/components/pages/admin/AdminUserDetail";
import AuditLog from "@/components/pages/admin/AuditLog";
import TicketDetailDialog from "@/components/pages/admin/TicketDetailDialog";
import UserManagement from "@/components/pages/admin/UserManagement";
import type { AdminMember } from "@/lib/api/admin";

jest.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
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

jest.mock("@/hooks/useAdminNotifications", () => ({
  useAdminNotifications: () => ({ notifications: [] }),
}));

const setLanguage = jest.fn(() => Promise.resolve());
jest.mock("@/hooks/useLanguage", () => ({
  useLanguage: () => ({ locale: "fr", setLanguage }),
}));

const detail: AdminMember = {
  _id: "member-1",
  full_name: "Morgan Lee",
  email: "morgan@example.com",
  role: "user",
  status: "active",
  createdAt: "2026-09-10T12:00:00.000Z",
  profile: {
    industry: "Information Technology",
    job_seeking_settings: { status: "actively_looking" },
  },
  sign_ins: [
    {
      _id: "event-1",
      eventType: "LOGIN_FAILURE",
      timestamp: "2026-09-10T12:00:00.000Z",
    },
  ],
};

jest.mock("@/hooks/useAdminUsers", () => ({
  useAdminUsers: () => ({
    users: [
      {
        id: "member-1",
        full_name: "Morgan Lee",
        email: "morgan@example.com",
        registeredAt: "2026-09-10T12:00:00.000Z",
        applications: 2,
        status: "active",
      },
    ],
    total: 1,
    totalPages: 1,
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
  useAdminMemberCounts: () => ({ counts: undefined }),
  useAdminMemberDetail: () => ({
    member: detail,
    isLoading: false,
    mutate: jest.fn(),
  }),
}));

jest.mock("@/hooks/useAdminTeam", () => ({
  ...jest.requireActual("@/hooks/useAdminTeam"),
  useAdminTeam: () => ({
    members: [],
    invites: [],
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
}));

jest.mock("@/hooks/useAdminAuditLog", () => ({
  ...jest.requireActual("@/hooks/useAdminAuditLog"),
  useAdminAuditLog: () => ({
    entries: [
      {
        id: "log-1",
        action: "JOB_APPROVED",
        actor: { id: "", name: null },
        createdAt: "2026-09-10T12:00:00.000Z",
      },
    ],
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
  }),
}));

const french = (ui: React.ReactElement) =>
  renderWithIntl(ui, { locale: "fr" });

const heading = (name: string) => screen.getByRole("heading", { name });
const absent = (...english: string[]) => {
  for (const words of english) {
    expect(screen.queryByText(words)).not.toBeInTheDocument();
  }
};

describe("console people screens in French", () => {
  it("draws the sidebar", () => {
    french(<AdminSidebar isMobileOpen={false} onCloseMobile={() => {}} />);

    expect(
      screen.getByRole("link", { name: "Tableau de bord" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Console d'administration")).toBeInTheDocument();
    absent("Dashboard", "Admin Console", "All systems operational");
  });

  it("puts the language switcher in the top bar, beside the profile", async () => {
    const user = userEvent.setup();
    french(<AdminTopBar onOpenMobileMenu={() => {}} />);

    expect(
      screen.getByRole("button", { name: "Ouvrir la navigation" }),
    ).toBeInTheDocument();
    const switcher = within(screen.getByRole("group", { name: "Langue" }));
    expect(switcher.getByRole("button", { name: "Français" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(switcher.getByRole("button", { name: /English/ }));
    expect(setLanguage).toHaveBeenCalledWith("en");

    await user.click(screen.getByRole("button", { name: /Administration/ }));
    expect(screen.getByText("Se déconnecter")).toBeInTheDocument();
    absent("Settings", "Sign out");
  });

  it("draws the member list", () => {
    french(<UserManagement />);

    expect(heading("Gestion des utilisateurs")).toBeInTheDocument();
    expect(screen.getByText("Courriel")).toBeInTheDocument();
    expect(screen.getByText("actif")).toBeInTheDocument();
    absent("User Management", "Total members", "active");
  });

  it("draws a member, and asks in French before suspending", async () => {
    const user = userEvent.setup();
    french(<AdminUserDetail userId="member-1" />);

    expect(heading("Identité")).toBeInTheDocument();
    expect(screen.getByText("Technologies de l'information")).toBeInTheDocument();
    expect(screen.getByText("en recherche active")).toBeInTheDocument();
    expect(screen.getByText("Échec de connexion")).toBeInTheDocument();
    absent("Identity", "Not provided", "Failed sign in", "Yes", "No");

    await user.click(
      screen.getByRole("button", { name: "Suspendre l'utilisateur" }),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    absent("Suspend this user?");
  });

  it("draws the team and its invite dialog", async () => {
    const user = userEvent.setup();
    french(<AdminTeam />);

    expect(heading("Équipe d'administration")).toBeInTheDocument();
    absent("Admin Team", "Total Admins", "No admins yet", "View audit log");

    await user.click(
      screen.getByRole("button", { name: "Inviter un administrateur" }),
    );
    expect(
      screen.getByRole("button", { name: "Envoyer l'invitation" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Examinateur")).toBeInTheDocument();
    absent("Invite an admin", "Full name", "Reviewer");
  });

  it("names audit events in French", () => {
    french(<AuditLog />);

    expect(heading("Journal d'audit")).toBeInTheDocument();
    expect(screen.getByText("Offre approuvée")).toBeInTheDocument();
    expect(screen.getByText("Système")).toBeInTheDocument();
    absent("Audit Log", "Approved job", "System");
  });

  it("draws a support ticket, leaving what people typed alone", () => {
    french(
      <TicketDetailDialog
        ticket={{
          id: "ticket-1",
          reference: "TK-1",
          subject: "Cannot upload",
          description: "The file is refused.",
          type: "bug_report",
          status: "open",
          priority: "high",
          submitter: {
            id: "member-1",
            name: "Morgan Lee",
            email: "morgan@example.com",
          },
          createdAt: "2026-09-10T12:00:00.000Z",
          updatedAt: "2026-09-10T12:00:00.000Z",
          responses: [],
          assignedTo: null,
        }}
        onClose={() => {}}
        onTicketChange={() => {}}
      />,
    );

    expect(heading("Cannot upload")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Envoyer la réponse" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Signalement de bogue")).toBeInTheDocument();
    absent("Send Reply", "Bug Report", "No responses yet.");
  });

  it("draws the invite page", () => {
    french(<AcceptInviteForm token="abc" />);

    expect(
      heading("Accepter l'invitation d'administration"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Se connecter" })).toBeInTheDocument();
    absent("Accept admin invite", "Confirm password", "Sign in");
  });
});
