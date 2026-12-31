/**
 * The province dropdown in the sign-up wizard, in both languages.
 *
 * __tests__/lib/regions.test.ts covers the lookup itself. This covers the
 * wiring: that the component hands its own translator to lib/regions and gets
 * the reader's language back, through a real NextIntlClientProvider and the
 * real catalogues, rather than through a mock that would agree with it
 * whatever it did.
 *
 * The step is the one call site where the shape of the field changes under
 * the reader: a dropdown of thirteen translated provinces in Canada, a
 * dropdown of fifty English state names in the US, and a free-text box
 * everywhere else. All three are asserted here, because a translation written
 * for the first shape is exactly how the other two break.
 */
import {
  renderWithIntl as render,
  screen,
  fireEvent,
} from "@/test-utils/renderWithIntl";
import { ContactInfoStep } from "@/components/pages/auth/signup/steps/ContactInfoStep";
import { INITIAL_FORM_DATA } from "@/types/signup";
import type { StepProps } from "@/types/signup";

function makeProps(overrides: Partial<StepProps> = {}): StepProps {
  return {
    formData: { ...INITIAL_FORM_DATA, country: "Canada" },
    errors: {},
    onFieldChange: jest.fn(),
    onNext: jest.fn(),
    onBack: jest.fn(),
    currentStep: 2,
    totalSteps: 5,
    ...overrides,
  };
}

/** Open the province dropdown and read the options it shows, in order. */
function openProvinces(): string[] {
  const triggers = screen.getAllByRole("combobox");
  // The country select is the first combobox on the step; the region one
  // follows it. Picked by position rather than by label because the label is
  // the thing under test and differs between the two languages.
  fireEvent.click(triggers[triggers.length - 1]);
  return screen.getAllByRole("option").map((o) => o.textContent ?? "");
}

describe("ContactInfoStep province dropdown", () => {
  it("shows the provinces in French, in French alphabetical order", () => {
    render(<ContactInfoStep {...makeProps()} />, { locale: "fr" });

    expect(openProvinces()).toEqual([
      "Alberta",
      "Colombie-Britannique",
      "Île-du-Prince-Édouard",
      "Manitoba",
      "Nouveau-Brunswick",
      "Nouvelle-Écosse",
      "Nunavut",
      "Ontario",
      "Québec",
      "Saskatchewan",
      "Terre-Neuve-et-Labrador",
      "Territoires du Nord-Ouest",
      "Yukon",
    ]);
  });

  it("shows them in English on the English page", () => {
    render(<ContactInfoStep {...makeProps()} />);

    const labels = openProvinces();
    expect(labels).toContain("Quebec");
    expect(labels).toContain("British Columbia");
    // Sorted on the name, so the territories land where a reader expects
    // rather than where their codes put them.
    expect(labels.indexOf("Northwest Territories")).toBeLessThan(
      labels.indexOf("Nova Scotia"),
    );
  });

  it("sends the code, not the translated name", () => {
    // The API validates state_province against the code list, so a French
    // page that posted "Québec" would be a 400 nobody saw in English.
    const onFieldChange = jest.fn();
    render(<ContactInfoStep {...makeProps({ onFieldChange })} />, {
      locale: "fr",
    });

    openProvinces();
    fireEvent.click(screen.getByRole("option", { name: "Québec" }));
    expect(onFieldChange).toHaveBeenCalledWith("state_province", "QC");
  });

  it("shows a stored code back in the reader's language", () => {
    render(
      <ContactInfoStep
        {...makeProps({
          formData: {
            ...INITIAL_FORM_DATA,
            country: "Canada",
            state_province: "NS",
          },
        })}
      />,
      { locale: "fr" },
    );

    expect(screen.getByRole("combobox", { name: /province/i })).toHaveTextContent(
      "Nouvelle-Écosse",
    );
  });

  it("keeps the US states listed, in English, on the French page", () => {
    render(
      <ContactInfoStep
        {...makeProps({
          formData: { ...INITIAL_FORM_DATA, country: "United States" },
        })}
      />,
      { locale: "fr" },
    );

    const labels = openProvinces();
    expect(labels.length).toBeGreaterThan(50);
    expect(labels).toContain("California");
  });

  it("still offers a free-text box for a country with no region list", () => {
    render(
      <ContactInfoStep
        {...makeProps({
          formData: { ...INITIAL_FORM_DATA, country: "Nigeria" },
        })}
      />,
      { locale: "fr" },
    );

    expect(screen.getByRole("textbox", { name: /province ou état/i })).toBeInTheDocument();
  });
});
