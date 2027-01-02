import { renderWithIntl, screen } from "@/test-utils/renderWithIntl";
import "@testing-library/jest-dom";
import { SWRConfig } from "swr";
import Inbox from "@/components/pages/dashboard/inbox/Inbox";
import Notifications from "@/components/pages/dashboard/notifications/Notifications";
import CommunityPage from "@/app/(unlocalized)/dashboard/community/page";
import { getMessageThreads, getThreadMessages } from "@/lib/api/messages";

jest.mock("@/lib/api/messages", () => ({
  getMessageThreads: jest.fn(),
  getThreadMessages: jest.fn(),
  sendThreadMessage: jest.fn(),
  sendThreadAttachment: jest.fn(),
}));
jest.mock("@/hooks/useThreadSocket", () => ({ useThreadSocket: jest.fn() }));
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: undefined }),
}));
jest.mock("@/components/auth/AuthGuard", () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock("@/hooks/useNotifications", () => ({
  useNotifications: () => ({
    notifications: [
      {
        _id: "n1",
        type: "system",
        title: "Welcome aboard",
        description: "Sent by the server",
        is_read: false,
        createdAt: new Date().toISOString(),
      },
    ],
    unreadCount: 1,
    isLoading: false,
    isError: false,
    mutate: jest.fn(),
    markRead: jest.fn(),
    markAllRead: jest.fn(),
    removeNotification: jest.fn(),
    clearAll: jest.fn(),
  }),
}));

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = jest.fn();
});

describe("signed-in screens in French", () => {
  it("draws the inbox in French", async () => {
    (getMessageThreads as jest.Mock).mockResolvedValue([
      {
        application_id: "app-1",
        side: "applicant",
        counterpart: {},
        job: { role: "Shuttle Driver", company_name: "Northline" },
        unread_count: 0,
      },
    ]);
    (getThreadMessages as jest.Mock).mockResolvedValue({ messages: [] });
    renderWithIntl(
      <SWRConfig value={{ provider: () => new Map() }}>
        <Inbox />
      </SWRConfig>,
      { locale: "fr" },
    );

    expect(
      screen.getByRole("heading", { name: "Messagerie" }),
    ).toBeInTheDocument();
    expect(
      (await screen.findAllByText("Shuttle Driver · vous avez postulé")).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "Envoyer le message" }),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Écrivez votre message..."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Inbox|you applied|No messages yet/),
    ).not.toBeInTheDocument();
  });

  it("draws notifications in French and leaves the server's words alone", () => {
    renderWithIntl(<Notifications />, { locale: "fr" });

    expect(
      screen.getByRole("button", { name: "Tout marquer comme lu" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Supprimer la notification" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 non lue")).toBeInTheDocument();
    expect(screen.getByText("À l'instant")).toBeInTheDocument();
    expect(screen.getByText("Welcome aboard")).toBeInTheDocument();
    expect(
      screen.queryByText(/Mark all read|Clear all|unread|Just now/),
    ).not.toBeInTheDocument();
  });

  it("draws the community page in French", () => {
    renderWithIntl(<CommunityPage />, { locale: "fr" });

    expect(
      screen.getByRole("heading", { name: "La communauté arrive bientôt" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voir les emplois" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/coming soon/)).not.toBeInTheDocument();
  });
});
