/**
 * Account settings, the data export panel and the language section in French.
 */
import React from "react";
import { fireEvent, screen } from "@testing-library/react";
import AccountSettings from "@/components/pages/dashboard/settings/AccountSettings";
import { renderWithIntl } from "@/test-utils/renderWithIntl";

const refresh = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const patchUserProfile = jest.fn((update: { locale: string }) => {
  void update;
  return Promise.resolve();
});
jest.mock("@/lib/api/profile", () => ({
  patchUserProfile: (update: { locale: string }) => patchUserProfile(update),
}));

jest.mock("@/lib/api", () => ({
  changePassword: jest.fn(),
  deactivateAccount: jest.fn(),
  updateUserSettings: jest.fn(),
  getDataExportStatus: jest.fn(() => Promise.resolve({ data: null })),
  requestDataExport: jest.fn(),
  dataExportDownloadUrl: jest.fn(),
}));

const mockProfileHook = {
  userProfile: { email: "person@example.com", full_name: "Person" },
  isLoading: false,
  mutateProfile: jest.fn(),
};
jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => mockProfileHook,
}));
jest.mock("@/hooks/useAccessibility", () => ({
  useAccessibility: () => ({
    textSize: "normal",
    highContrast: false,
    setTextSize: jest.fn(),
    setHighContrast: jest.fn(),
  }),
}));
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));
jest.mock("@/components/tour/TourProvider", () => ({
  useTour: () => ({ start: jest.fn() }),
}));
jest.mock("@/components/auth/AuthGuard", () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("AccountSettings in French", () => {
  it("shows French headings and buttons, and none of the English", async () => {
    renderWithIntl(<AccountSettings />, { locale: "fr" });

    for (const name of [
      "Paramètres du compte",
      "Renseignements sur le compte",
      "Langue",
      "Mot de passe et sécurité",
      "Préférences d'emploi",
      "Préférences de notification",
      "Préférences d'accessibilité",
      "Confidentialité et données",
    ]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(
      await screen.findByRole("button", { name: "Demander votre archive" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Changer le mot de passe" }),
    ).toBeInTheDocument();
    expect(
      document.body.textContent?.match(
        /Account settings|\bPassword|Job Preferences|Privacy|Download|Deactivate|Entry Level|No preference/g,
      ),
    ).toBeNull();
  });

  it("puts the language section right after Account Information", () => {
    renderWithIntl(<AccountSettings />);
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((node) => node.textContent);
    expect(headings.slice(0, 3)).toEqual([
      "Account Information",
      "Language",
      "Password & Security",
    ]);
  });

  it("offers a labelled radio pair showing the current language", () => {
    renderWithIntl(<AccountSettings />, { locale: "fr" });
    expect(screen.getByRole("radio", { name: "Français" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "English" })).not.toBeChecked();

    fireEvent.click(screen.getByRole("radio", { name: "English" }));
    expect(refresh).toHaveBeenCalled();
    expect(patchUserProfile).toHaveBeenCalledWith({ locale: "en" });
  });

  it("asks for the French confirmation word, with or without its accent", () => {
    renderWithIntl(<AccountSettings />, { locale: "fr" });
    fireEvent.click(
      screen.getByRole("button", { name: "Désactiver mon compte" }),
    );
    const confirm = screen.getByRole("button", { name: "Désactiver le compte" });
    fireEvent.change(screen.getByLabelText("Confirmez votre mot de passe"), {
      target: { value: "secret" },
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Tapez/), {
      target: { value: "DESACTIVER" },
    });
    expect(confirm).toBeEnabled();
  });
});
