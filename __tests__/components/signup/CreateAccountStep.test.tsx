/**
 * Tests for the deferred password checklist: hidden by default, revealed only
 * when Continue is attempted with a password that doesn't meet the rules, then
 * hidden again the moment it does. Keeps the form clean while preserving help
 * exactly when it's needed.
 */
// renderWithIntl, not rtl's render: this step reads its labels from the
// message catalogue, and useTranslations throws without a provider above it.
import {
  renderWithIntl as render,
  screen,
  fireEvent,
} from "@/test-utils/renderWithIntl";
import { CreateAccountStep } from "@/components/pages/auth/signup/steps/CreateAccountStep";
import { INITIAL_FORM_DATA } from "@/types/signup";
import type { StepProps } from "@/types/signup";

// Stub the debounced availability hook so these tests stay offline and
// deterministic — its own logic is exercised separately.
jest.mock("@/hooks/useEmailAvailability", () => ({
  useEmailAvailability: jest.fn(() => "idle"),
}));
import { useEmailAvailability } from "@/hooks/useEmailAvailability";
const mockAvailability = useEmailAvailability as jest.Mock;
beforeEach(() => mockAvailability.mockReturnValue("idle"));

function makeProps(overrides: Partial<StepProps> = {}): StepProps {
  return {
    formData: {
      ...INITIAL_FORM_DATA,
      full_name: "Adele",
      email: "adele@example.com",
      password: "abc",
      confirmPassword: "abc",
    },
    errors: {},
    onFieldChange: jest.fn(),
    onNext: jest.fn(),
    onBack: jest.fn(),
    currentStep: 1,
    totalSteps: 5,
    ...overrides,
  };
}

const RULE = /At least 8 characters/i;
const continueButton = () =>
  screen.getByRole("button", { name: /continue/i });

describe("CreateAccountStep - deferred password checklist", () => {
  it("hides the checklist until Continue is attempted", () => {
    render(<CreateAccountStep {...makeProps()} />);
    expect(screen.queryByText(RULE)).toBeNull();
  });

  it("reveals the checklist on a Continue with a weak password", () => {
    const onNext = jest.fn();
    render(<CreateAccountStep {...makeProps({ onNext })} />);
    fireEvent.click(continueButton());
    expect(onNext).toHaveBeenCalled();
    expect(screen.getByText(RULE)).toBeInTheDocument();
  });

  it("hides the checklist again once the password is valid", () => {
    const props = makeProps();
    const { rerender } = render(<CreateAccountStep {...props} />);
    fireEvent.click(continueButton());
    expect(screen.getByText(RULE)).toBeInTheDocument();

    rerender(
      <CreateAccountStep
        {...makeProps({
          formData: {
            ...props.formData,
            password: "TestPass123",
            confirmPassword: "TestPass123",
          },
        })}
      />,
    );
    expect(screen.queryByText(RULE)).toBeNull();
  });

  it("disables Continue until every field has content", () => {
    render(
      <CreateAccountStep
        {...makeProps({
          formData: { ...INITIAL_FORM_DATA, full_name: "Adele" },
        })}
      />,
    );
    expect(continueButton()).toBeDisabled();
  });

  it("warns, links to sign in, and blocks Continue when the email is taken", () => {
    mockAvailability.mockReturnValue("taken");
    render(<CreateAccountStep {...makeProps()} />);

    expect(screen.getByText(/already exists/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /sign in instead/i }),
    ).toHaveAttribute("href", "/signin");
    expect(continueButton()).toBeDisabled();
  });
});

/**
 * The step is on a translated page, and three pieces of it were typed into
 * the markup in English: the line under the email while it is checked, the
 * way out when the address is taken, and the whole of the password field's
 * own copy (its checklist and the show and hide button).
 */
describe("CreateAccountStep in French", () => {
  const french = (overrides: Partial<StepProps> = {}) =>
    render(<CreateAccountStep {...makeProps(overrides)} />, { locale: "fr" });

  it("says it is checking the address, in French", () => {
    mockAvailability.mockReturnValue("checking");
    french();

    expect(
      screen.getByText("Vérification de la disponibilité..."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/checking availability/i)).toBeNull();
  });

  it("offers sign-in, in French, when the address is taken", () => {
    mockAvailability.mockReturnValue("taken");
    french();

    // The arrow beside the words is decoration and is not read out.
    const link = screen.getByRole("link", { name: "Se connecter plutôt" });
    expect(link).toHaveAttribute("href", "/signin");
    expect(screen.queryByText(/sign in instead/i)).toBeNull();
  });

  it("lists the password rules in French", () => {
    french();
    fireEvent.click(screen.getByRole("button", { name: /continuer/i }));

    for (const rule of [
      "Au moins 8 caractères",
      "Au moins une majuscule",
      "Au moins une minuscule",
      "Au moins un chiffre",
    ]) {
      expect(screen.getByText(rule)).toBeInTheDocument();
    }
    expect(screen.queryByText(/at least/i)).toBeNull();
  });

  it("names the show and hide button in French", () => {
    french();

    const [toggle] = screen.getAllByRole("button", {
      name: "Afficher le mot de passe",
    });
    fireEvent.click(toggle);
    expect(
      screen.getAllByRole("button", { name: "Masquer le mot de passe" }).length,
    ).toBeGreaterThan(0);
  });
});

describe("CreateAccountStep in English", () => {
  it("keeps the password field's own copy as it read before", () => {
    render(<CreateAccountStep {...makeProps()} />);
    fireEvent.click(continueButton());

    for (const rule of [
      "At least 8 characters",
      "At least one uppercase letter",
      "At least one lowercase letter",
      "At least one number",
    ]) {
      expect(screen.getByText(rule)).toBeInTheDocument();
    }
    expect(
      screen.getAllByRole("button", { name: "Show password" }).length,
    ).toBeGreaterThan(0);
  });

  it("says it is checking the address", () => {
    mockAvailability.mockReturnValue("checking");
    render(<CreateAccountStep {...makeProps()} />);

    expect(screen.getByText("Checking availability...")).toBeInTheDocument();
  });
});
