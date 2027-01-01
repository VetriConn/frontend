/**
 * The sign-in screen on a phone.
 *
 * The screen scrolled sideways, for two reasons measured in a browser at a
 * 320px viewport:
 *
 *  - The form column carried the desktop padding (4rem a side) at every
 *    width. It is the whole page on a phone, and the site's own text-size
 *    setting scales the rem, so at Extra-large the column needed 395px.
 *  - The two trust badges sat in a row that could not wrap. In French the
 *    pair is 307px wide at Extra-large, and wider than a 320px screen leaves
 *    room for at the default size.
 *
 * jsdom has no layout, so both are asserted as the classes that do the work,
 * as the other public screens are in publicScreens.test.tsx.
 */
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import { SignIn } from "@/components/pages/auth/SignIn";
import type { Locale } from "@/i18n/routing";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/signin",
}));

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

jest.mock("@/hooks/useSessionCache", () => ({
  useSessionCache: () => ({
    resetSessionCache: jest.fn(),
    startSession: jest.fn(),
  }),
}));

jest.mock("@/lib/api", () => ({ loginUser: jest.fn() }));
jest.mock("@/lib/api/auth", () => ({ resendVerificationEmail: jest.fn() }));

const catalogue = (locale: Locale) => (locale === "fr" ? fr : en);

/** The nearest ancestor that carries a padding class: the form column. */
const columnOf = (node: HTMLElement): HTMLElement => {
  let current: HTMLElement | null = node;
  while (current && !/(^|\s)(p|px)-\d/.test(current.className)) {
    current = current.parentElement;
  }
  if (!current) throw new Error("no padded column above the form");
  return current;
};

describe.each(["en", "fr"] as const)("the sign-in screen (%s)", (locale) => {
  it("steps the form column's padding up with the screen", () => {
    renderWithIntl(<SignIn />, { locale });

    const heading = screen.getByRole("heading", {
      level: 2,
      name: catalogue(locale).Auth.signInHeading,
    });
    const column = columnOf(heading.parentElement as HTMLElement);

    // A phone gets a phone's padding. The desktop value starts at md, where
    // the picture beside the form appears.
    expect(column).toHaveClass("px-5", "py-10", "sm:p-10", "md:p-16");
    expect(column).not.toHaveClass("p-16");
  });

  it("lets the trust badges wrap onto a second line", () => {
    renderWithIntl(<SignIn />, { locale });

    const row = screen.getByText(catalogue(locale).Auth.trustSecure)
      .parentElement?.parentElement as HTMLElement;
    expect(row).toHaveClass("flex-wrap", "gap-x-6", "gap-y-2");
    expect(row).not.toHaveClass("gap-6");
  });
});
