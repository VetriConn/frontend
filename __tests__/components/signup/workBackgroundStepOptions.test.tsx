/**
 * The two dropdowns of the sign-up wizard's work step, in both languages.
 *
 * __tests__/lib/profile-options.test.ts covers the lookup itself. This covers
 * the wiring: that the step hands its own translator to lib/profile-options
 * and shows the reader's language back, through a real NextIntlClientProvider
 * and the real catalogues. The step used to pass the English lists straight
 * to the dropdowns, so a French reader chose between "Government & Public
 * Administration" and "3 to 5 years" on a French page.
 *
 * What is stored does not move: the value sent on a pick is the English
 * string the API and the dashboard already know.
 */
import {
  renderWithIntl as render,
  screen,
  fireEvent,
} from "@/test-utils/renderWithIntl";
import { WorkBackgroundStep } from "@/components/pages/auth/signup/steps/WorkBackgroundStep";
import { createTranslator } from "next-intl";
import en from "@/messages/en";
import {
  localizedExperienceLevels,
  localizedIndustryOptions,
} from "@/lib/profile-options";
import { INITIAL_FORM_DATA } from "@/types/signup";
import type { StepProps } from "@/types/signup";

function makeProps(overrides: Partial<StepProps> = {}): StepProps {
  return {
    formData: { ...INITIAL_FORM_DATA },
    errors: {},
    onFieldChange: jest.fn(),
    onNext: jest.fn(),
    onBack: jest.fn(),
    onSkip: jest.fn(),
    currentStep: 3,
    totalSteps: 5,
    ...overrides,
  };
}

/**
 * Open one of the step's two dropdowns and read the options it shows, in
 * order. Picked by position because the label is part of what is translated:
 * the industry dropdown is the first combobox on the step, the experience
 * one the second.
 */
function openDropdown(position: 0 | 1): string[] {
  fireEvent.click(screen.getAllByRole("combobox")[position]);
  return screen.getAllByRole("option").map((o) => o.textContent ?? "");
}

describe("WorkBackgroundStep dropdowns", () => {
  it("names every industry in French, in the curated order", () => {
    render(<WorkBackgroundStep {...makeProps()} />, { locale: "fr" });

    expect(openDropdown(0)).toEqual([
      "Gouvernement et administration publique",
      "Défense et forces armées",
      "Soins de santé et services médicaux",
      "Technologies de l'information",
      "Génie",
      "Logistique et chaîne d'approvisionnement",
      "Éducation et formation",
      "Construction et métiers",
      "Finances et comptabilité",
      "Application de la loi et sécurité",
      "Transport",
      "Télécommunications",
      "Fabrication",
      "Organismes sans but lucratif et communautaires",
      "Autre",
    ]);
  });

  it("names every span of experience in French", () => {
    render(<WorkBackgroundStep {...makeProps()} />, { locale: "fr" });

    expect(openDropdown(1)).toEqual([
      "0 à 2 ans",
      "3 à 5 ans",
      "6 à 10 ans",
      "11 à 15 ans",
      "16 à 20 ans",
      "Plus de 20 ans",
    ]);
  });

  it("shows every option under its English name on the English page", () => {
    const t = createTranslator({
      locale: "en",
      messages: en,
      namespace: "Signup",
    });
    const { unmount } = render(<WorkBackgroundStep {...makeProps()} />);
    expect(openDropdown(0)).toEqual(
      localizedIndustryOptions(t).map((o) => o.label),
    );
    unmount();

    render(<WorkBackgroundStep {...makeProps()} />);
    expect(openDropdown(1)).toEqual(
      localizedExperienceLevels(t).map((o) => o.label),
    );
  });

  it("sends the stored value, not the translated name", () => {
    // The profile stores the English string and the dashboard's dropdown
    // matches on it, so a French page that posted "Génie" would leave the
    // member's industry blank the first time they opened their profile.
    const onFieldChange = jest.fn();
    const { unmount } = render(
      <WorkBackgroundStep {...makeProps({ onFieldChange })} />,
      { locale: "fr" },
    );

    openDropdown(0);
    fireEvent.click(screen.getByRole("option", { name: "Génie" }));
    expect(onFieldChange).toHaveBeenCalledWith("industry", "Engineering");
    unmount();

    render(<WorkBackgroundStep {...makeProps({ onFieldChange })} />, {
      locale: "fr",
    });
    openDropdown(1);
    fireEvent.click(screen.getByRole("option", { name: "3 à 5 ans" }));
    expect(onFieldChange).toHaveBeenCalledWith(
      "years_of_experience",
      "3-5 years",
    );
  });

  it("shows a stored value back in the reader's language", () => {
    render(
      <WorkBackgroundStep
        {...makeProps({
          formData: {
            ...INITIAL_FORM_DATA,
            industry: "Defence & Military",
            years_of_experience: "20+ years",
          },
        })}
      />,
      { locale: "fr" },
    );

    const [industry, experience] = screen.getAllByRole("combobox");
    expect(industry).toHaveTextContent("Défense et forces armées");
    expect(experience).toHaveTextContent("Plus de 20 ans");
  });
});
