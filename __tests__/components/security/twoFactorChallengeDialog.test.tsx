/**
 * The second step of signing in, in the reader's language.
 *
 * The dialog is rendered from one place, the sign-in screen, which is a
 * translated page. Its copy was typed into the component in English, so a
 * French reader who had turned on two-factor authentication signed in on a
 * French page and was then asked for their code in English.
 */
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import TwoFactorChallengeDialog from "@/components/security/TwoFactorChallengeDialog";
import { ApiError } from "@/lib/api/client";
import {
  challengeTwoFactor,
  challengeTwoFactorRecovery,
} from "@/lib/api/two-factor";
import type { Locale } from "@/i18n/routing";

jest.mock("@/lib/api/two-factor", () => ({
  challengeTwoFactor: jest.fn(),
  challengeTwoFactorRecovery: jest.fn(),
}));

const mockChallenge = challengeTwoFactor as jest.MockedFunction<
  typeof challengeTwoFactor
>;
const mockRecovery = challengeTwoFactorRecovery as jest.MockedFunction<
  typeof challengeTwoFactorRecovery
>;

const onClose = jest.fn();
const onVerified = jest.fn();

const open = (locale: Locale, emailHint?: string) =>
  renderWithIntl(
    <TwoFactorChallengeDialog
      open
      emailHint={emailHint}
      onClose={onClose}
      onVerified={onVerified}
    />,
    { locale },
  );

beforeEach(() => {
  jest.clearAllMocks();
});

describe("TwoFactorChallengeDialog in French", () => {
  const copy = fr.Auth;

  it("asks for the code in French, and says who is signing in", () => {
    open("fr", "dana@example.com");

    expect(
      screen.getByRole("dialog", { name: copy.twoFactorTitle }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Connexion en tant que dana@example.com"),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.twoFactorCodeLabel)).toBeInTheDocument();
    expect(screen.getByText(copy.twoFactorCodeHelp)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: copy.twoFactorVerify }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: copy.twoFactorCancel }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: copy.twoFactorClose }),
    ).toBeInTheDocument();
  });

  it("leaves none of the English copy on screen, in either mode", async () => {
    const user = userEvent.setup();
    const { container } = open("fr");

    const english = Object.entries(en.Auth)
      .filter(([key]) => key.startsWith("twoFactor"))
      .map(([, value]) => value)
      // The one with a placeholder never appears verbatim.
      .filter((value) => !value.includes("{"));
    expect(english.length).toBeGreaterThan(10);

    const text = () =>
      `${container.textContent} ${[...container.querySelectorAll("[aria-label]")]
        .map((node) => node.getAttribute("aria-label"))
        .join(" ")}`;

    for (const phrase of english) expect(text()).not.toContain(phrase);
    await user.click(
      screen.getByRole("button", { name: copy.twoFactorUseRecovery }),
    );
    expect(
      screen.getByRole("dialog", { name: copy.twoFactorRecoveryTitle }),
    ).toBeInTheDocument();
    for (const phrase of english) expect(text()).not.toContain(phrase);
  });

  it("refuses a code that is not six digits, in French, without calling the API", async () => {
    const user = userEvent.setup();
    open("fr");

    await user.type(screen.getByRole("textbox"), "123");
    await user.click(screen.getByRole("button", { name: copy.twoFactorVerify }));

    expect(screen.getByText(copy.twoFactorCodeInvalid)).toBeInTheDocument();
    expect(mockChallenge).not.toHaveBeenCalled();
  });

  it("refuses a recovery code that is too short, in French", async () => {
    const user = userEvent.setup();
    open("fr");

    await user.click(
      screen.getByRole("button", { name: copy.twoFactorUseRecovery }),
    );
    await user.type(screen.getByRole("textbox"), "AB12");
    await user.click(screen.getByRole("button", { name: copy.twoFactorVerify }));

    expect(screen.getByText(copy.twoFactorRecoveryInvalid)).toBeInTheDocument();
    expect(mockRecovery).not.toHaveBeenCalled();
  });

  /*
   * What a failed check prints, with the two things lib/api/client.ts
   * really throws: the API's refusal (an ApiError) and its own English line
   * for a request that got no answer (a plain Error). Both are printed as
   * they arrive.
   *
   * So the second is English on the French page. That is a known gap and an
   * open decision, whether a translated page prints its own sentence for a
   * failure that is not the API's answer, and this case states what happens
   * today so that the answer, when it comes, has a test to change.
   * Auth.twoFactorFailed is what the dialog falls back to for a failure
   * that is not an Error at all, which the client never throws.
   */
  it("prints the sentence the failure carries, the API's or the client's own", async () => {
    const user = userEvent.setup();
    const offline =
      "Network error: Unable to connect to the server. Please try again.";
    mockChallenge.mockRejectedValueOnce(new ApiError(401, "Invalid code"));
    mockChallenge.mockRejectedValueOnce(new Error(offline));
    open("fr");

    await user.type(screen.getByRole("textbox"), "123456");
    await user.click(screen.getByRole("button", { name: copy.twoFactorVerify }));
    expect(await screen.findByText("Invalid code")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: copy.twoFactorVerify }));
    expect(await screen.findByText(offline)).toBeInTheDocument();
    expect(screen.queryByText(copy.twoFactorFailed)).not.toBeInTheDocument();
    expect(onVerified).not.toHaveBeenCalled();
  });
});

describe("TwoFactorChallengeDialog in French, one name for each thing", () => {
  it("calls the code and the feature the same thing in every line of both modes", async () => {
    // The title says "Vérification en deux étapes" and the label, the toggle
    // and the error say "code de récupération". The help line under the
    // field said "codes de secours" and "authentification à deux facteurs":
    // a reader asked for one thing was told, a sentence later, to enter
    // another.
    const user = userEvent.setup();
    open("fr");
    const dialog = screen.getByRole("dialog");

    expect(dialog).not.toHaveTextContent(/secours|deux facteurs/i);

    await user.click(
      screen.getByRole("button", { name: fr.Auth.twoFactorUseRecovery }),
    );

    expect(dialog).not.toHaveTextContent(/secours|deux facteurs/i);
    expect(dialog).toHaveTextContent("codes de récupération");
    expect(dialog).toHaveTextContent("vérification en deux étapes");
  });
});

describe("TwoFactorChallengeDialog in English", () => {
  it("still reads as it did before the copy moved to the catalogue", () => {
    open("en", "dana@example.com");

    expect(
      screen.getByRole("dialog", { name: "Two-factor verification" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Signing in as dana@example.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Verify" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Use a recovery code" }),
    ).toBeInTheDocument();
  });

  it("verifies a six-digit code and reports back", async () => {
    const user = userEvent.setup();
    mockChallenge.mockResolvedValue(undefined as never);
    open("en");

    await user.type(screen.getByRole("textbox"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    expect(mockChallenge).toHaveBeenCalledWith("123456");
    expect(onVerified).toHaveBeenCalledTimes(1);
  });

  it("says who is signing in only when it knows", () => {
    open("en");
    expect(screen.getByText("Secure account access")).toBeInTheDocument();
  });
});

describe("TwoFactorChallengeDialog footer", () => {
  // jsdom has no layout, so the footer is asserted as the thing that does the
  // work: the classes that let it wrap. It was one row that could not, so its
  // narrowest was the toggle's longest word plus both buttons, and the panel
  // clips what runs past its edge. With the French labels that cut into the
  // Verify button on a phone.
  const cases: Array<[Locale, typeof en.Auth]> = [
    ["en", en.Auth],
    ["fr", fr.Auth],
  ];

  it.each(cases)(
    "lets the toggle and the buttons take a line each, in %s",
    (locale, copy) => {
      open(locale);

      const pair = screen.getByRole("button", {
        name: copy.twoFactorVerify,
      }).parentElement;
      const footer = pair?.parentElement;

      expect(pair).toContainElement(
        screen.getByRole("button", { name: copy.twoFactorCancel }),
      );
      expect(footer).toContainElement(
        screen.getByRole("button", { name: copy.twoFactorUseRecovery }),
      );
      expect(footer).toHaveClass("flex", "flex-wrap");
      // On a line of its own the pair stays on the right, and the two
      // buttons may stack in turn.
      expect(pair).toHaveClass("flex", "flex-wrap", "ml-auto");
    },
  );

  it.each(cases)(
    "keeps the toggle's icon whole when its label runs to two lines, in %s",
    async (locale, copy) => {
      const user = userEvent.setup();
      open(locale);

      const toRecovery = screen.getByRole("button", {
        name: copy.twoFactorUseRecovery,
      });
      expect(toRecovery).toHaveClass("text-left");
      expect(toRecovery.querySelector("svg")).toHaveClass("shrink-0");

      await user.click(toRecovery);

      // The longer of the two labels, and the one that clipped the most.
      expect(
        screen
          .getByRole("button", { name: copy.twoFactorUseApp })
          .querySelector("svg"),
      ).toHaveClass("shrink-0");
    },
  );
});
