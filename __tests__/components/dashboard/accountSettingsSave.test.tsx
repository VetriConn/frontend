/**
 * The settings page saves only the setting that changed.
 *
 * It used to send its whole state on every toggle. The profile response
 * left marketing consent out, so the state held promotionalEmails: false,
 * and turning on any unrelated toggle withdrew consent the person had given
 * (found in a browser test on 2026-11-29). The endpoint leaves alone any key
 * it is not sent, so sending one key is what keeps consent untouched.
 */
import React from "react";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import AccountSettings from "@/components/pages/dashboard/settings/AccountSettings";

const updateUserSettings = jest.fn((settings: Record<string, unknown>) => {
  void settings;
  return Promise.resolve({ message: "Settings updated" });
});

// The language section on the page redraws through the router.
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn() }),
}));

jest.mock("@/lib/api", () => ({
  changePassword: jest.fn(),
  deactivateAccount: jest.fn(),
  updateUserSettings: (settings: Record<string, unknown>) => updateUserSettings(settings),
}));

// One object for every render, as SWR gives. The page copies the profile into
// its state in an effect keyed on userProfile, so a fresh object per render
// would loop forever.
const mockProfileHook = {
  userProfile: {
    email: "person@example.com",
    full_name: "Person",
    promotional_emails: true,
    two_factor_enabled: false,
    notification_preferences: {
      email_notifications: true,
      job_alerts: true,
      application_updates: true,
      posting_updates: true,
      new_applications: true,
      messages: true,
      community_updates: false,
    },
    privacy_preferences: { profile_visibility: "everyone" },
    job_seeking_settings: {},
  },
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

jest.mock("@/components/pages/dashboard/settings/DataExportPanel", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("@/components/security/TwoFactorSetupDialog", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("@/components/security/DisableTwoFactorDialog", () => ({
  __esModule: true,
  default: () => null,
}));

describe("AccountSettings saves only what changed", () => {
  beforeEach(() => updateUserSettings.mockClear());

  it("shows marketing consent as the profile reports it", () => {
    renderWithIntl(<AccountSettings />);
    expect(screen.getByRole("switch", { name: "Marketing email" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("sends only the toggled key, never promotionalEmails", async () => {
    renderWithIntl(<AccountSettings />);
    fireEvent.click(screen.getByRole("switch", { name: "Community updates" }));

    await waitFor(() => expect(updateUserSettings).toHaveBeenCalledTimes(1));
    expect(updateUserSettings).toHaveBeenCalledWith({ communityUpdates: true });
    expect(updateUserSettings.mock.calls[0][0]).not.toHaveProperty("promotionalEmails");
  });

  it("sends promotionalEmails only when that toggle is used", async () => {
    renderWithIntl(<AccountSettings />);
    fireEvent.click(screen.getByRole("switch", { name: "Marketing email" }));

    await waitFor(() => expect(updateUserSettings).toHaveBeenCalledTimes(1));
    expect(updateUserSettings).toHaveBeenCalledWith({ promotionalEmails: false });
  });
});
