/**
 * The signed-in navigation bar: French words and the language switch.
 */
import React from "react";
import { fireEvent, screen, within } from "@testing-library/react";
import DashboardNavbar from "@/components/ui/DashboardNavbar";
import { renderWithIntl } from "@/test-utils/renderWithIntl";

const setLanguage = jest.fn((next: string) => {
  void next;
  return Promise.resolve();
});
jest.mock("@/hooks/useLanguage", () => ({
  useLanguage: () => ({
    locale: jest.requireActual<typeof import("next-intl")>("next-intl").useLocale(),
    setLanguage,
  }),
}));
jest.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ replace: jest.fn() }),
}));
jest.mock("@/components/ui/LanguageSwitcher", () => ({
  LanguageSwitcher: () => null,
}));
jest.mock("@/lib/api", () => ({ logoutUser: jest.fn() }));
jest.mock("@/hooks/useSessionCache", () => ({
  useSessionCache: () => ({ resetSessionCache: jest.fn() }),
}));
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: { full_name: "Jeanne Roy" } }),
}));
jest.mock("@/hooks/useAccessibility", () => ({
  useAccessibility: () => ({ textSize: "normal" }),
}));
jest.mock("@/hooks/useNotifications", () => ({
  useNotifications: () => ({ unreadCount: 0 }),
}));
jest.mock("@/hooks/useCompanies", () => ({
  useMyCompanies: () => ({ companies: [] }),
}));

describe("DashboardNavbar", () => {
  beforeEach(() => setLanguage.mockClear());

  it("is in French for a French reader", () => {
    renderWithIntl(<DashboardNavbar />, { locale: "fr" });
    expect(
      screen.getByRole("button", { name: "Trouver un emploi" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ouvrir le menu" })).toBeInTheDocument();
    expect(screen.getAllByText("Messagerie").length).toBeGreaterThan(0);
    expect(screen.getByText("Membre")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(
      /Find Jobs|My Postings|Inbox|Logout|Saved|Account Settings/,
    );
  });

  it("has the switch in the bar and in the drawer above Logout", () => {
    renderWithIntl(<DashboardNavbar />);
    const drawer = screen.getByRole("dialog", { hidden: true });
    const inDrawer = within(drawer).getByRole("group", {
      name: "Language",
      hidden: true,
    });
    const logout = within(drawer).getByRole("button", {
      name: "Logout",
      hidden: true,
    });
    expect(inDrawer.nextElementSibling).toBe(logout);
    expect(screen.getAllByRole("group", { name: "Language", hidden: true })).toHaveLength(2);
  });

  it("switches to the other language", () => {
    renderWithIntl(<DashboardNavbar />);
    fireEvent.click(
      screen.getAllByRole("button", { name: "View this page in Français" })[0],
    );
    expect(setLanguage).toHaveBeenCalledWith("fr");
  });

  it("lets the member's name give way, and nothing else in the row", () => {
    // jsdom has no layout, so this pins the classes that decide it. Without
    // min-w-0 on every box around the name, a long one widened the page.
    renderWithIntl(<DashboardNavbar />, { locale: "en" });
    const name = screen.getByTitle("Jeanne Roy");
    expect(name).toHaveClass("truncate");
    const account = name.closest("button") as HTMLElement;
    expect(account).toHaveClass("max-w-full");
    const slot = account.parentElement as HTMLElement;
    expect(slot).toHaveClass("min-w-0");
    for (const neighbour of Array.from(slot.parentElement?.children ?? [])) {
      if (neighbour !== slot) expect(neighbour).toHaveClass("shrink-0");
    }
  });
});
