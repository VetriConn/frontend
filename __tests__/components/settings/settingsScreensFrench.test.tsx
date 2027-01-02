/**
 * The two-step dialogs, the verification and account-ready screens and the
 * tour, in French.
 */
import React from "react";
import { act, screen } from "@testing-library/react";
import EmailVerification from "@/app/(unlocalized)/auth/email_verification/page";
import { AccountReadyPanel } from "@/components/pages/auth/AccountReadyPanel";
import DisableTwoFactorDialog from "@/components/security/DisableTwoFactorDialog";
import TwoFactorSetupDialog from "@/components/security/TwoFactorSetupDialog";
import { TourProvider, useTour } from "@/components/tour/TourProvider";
import { NetworkError } from "@/lib/api/client";
import { renderWithIntl } from "@/test-utils/renderWithIntl";

const startTwoFactorSetup = jest.fn();
jest.mock("@/lib/api/two-factor", () => ({
  startTwoFactorSetup: () => startTwoFactorSetup(),
  verifyTwoFactorSetup: jest.fn(),
  disableTwoFactor: jest.fn(),
}));
jest.mock("@/lib/api/tour", () => ({ markTourCompleted: jest.fn() }));
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));
jest.mock("@/components/ui/AuthHeader", () => ({ AuthHeader: () => null }));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const fr = { locale: "fr" as const };

describe("two-step dialogs in French", () => {
  it("offers to turn it off", () => {
    renderWithIntl(
      <DisableTwoFactorDialog open onClose={jest.fn()} onDisabled={jest.fn()} />,
      fr,
    );
    expect(
      screen.getByRole("heading", {
        name: "Désactiver la vérification en deux étapes?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Annuler" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Turn off|password|Cancel/);
  });

  it("walks through setup", async () => {
    startTwoFactorSetup.mockResolvedValue({
      qrCodeDataUrl: "data:,",
      secret: "ABC",
      recoveryCodes: [],
    });
    renderWithIntl(
      <TwoFactorSetupDialog open onClose={jest.fn()} onEnrolled={jest.fn()} />,
      fr,
    );
    expect(
      await screen.findByRole("button", { name: "J'ai balayé le code" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copier" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Scan|Step|Copy|Cancel/);
  });

  it("says a dropped connection in French", async () => {
    // What the French layout puts on <html>, and the error reads.
    document.documentElement.lang = "fr-CA";
    startTwoFactorSetup.mockRejectedValue(new NetworkError());
    renderWithIntl(
      <TwoFactorSetupDialog open onClose={jest.fn()} onEnrolled={jest.fn()} />,
      fr,
    );
    expect(await screen.findByText(/^Impossible de joindre le serveur/)).toBeInTheDocument();
  });
});

describe("verification screens in French", () => {
  it("explains a link with no token", () => {
    renderWithIntl(<EmailVerification />, fr);
    expect(
      screen.getByRole("heading", { name: "La vérification a échoué" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aller à la connexion" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Verification|Sign|token/);
  });

  it("counts down on the account-ready panel", () => {
    renderWithIntl(<AccountReadyPanel redirectAfter={5} />, fr);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Redirection dans 5 secondes…",
    );
    expect(
      screen.getByRole("link", { name: "Se connecter à votre compte" }),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/You|Sign in/);
  });
});

function Starter() {
  const { start } = useTour();
  return <button onClick={() => start("settings")}>go</button>;
}

describe("the tour in French", () => {
  it("words its popover from the catalogue", async () => {
    renderWithIntl(
      <TourProvider>
        <Starter />
      </TourProvider>,
      fr,
    );
    await act(async () => {
      screen.getByText("go").click();
    });
    expect(
      screen.getByRole("heading", { name: "Bienvenue dans votre tableau de bord" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Passer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Terminé" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Welcome|Skip|Done|Step/);
  });
});
