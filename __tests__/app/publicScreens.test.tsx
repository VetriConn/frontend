/**
 * /about, /faq and the 404 screen, rendered.
 *
 * __tests__/app/mainLandmark.test.ts reads every screen's source and fails
 * one that has no landmark. This is the other half for the two pages that
 * shipped without one: the landmark is in the DOM a reader is sent, it holds
 * the page's heading, and "Skip to main content" therefore has somewhere to
 * go, in both languages.
 *
 * The rest holds two fixes for the site's own text-size setting, which
 * scales the root font and everything sized in rem with it. Both were
 * measured in a browser at a 320px viewport with Extra-large text:
 *
 *  - /about's closing button was held on one line and measured 350px in
 *    English and 368px in French, so the page scrolled sideways. It may wrap.
 *  - The 404 numeral at text-9xl made its block 334px wide. It is a step
 *    smaller below sm.
 *
 * jsdom has no layout, so those two are asserted as the classes that do the
 * work.
 */
import { screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { createTranslator } from "next-intl";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import AboutPage from "@/app/[locale]/about/page";
import FaqPage from "@/app/[locale]/faq/page";
import NotFound from "@/app/[locale]/not-found";
import type { Messages } from "@/messages/en";
import type { Locale } from "@/i18n/routing";

/** The locale the page under test asked for, as setRequestLocale saw it. */
const mockRequest: { locale: Locale } = { locale: "en" };

jest.mock("next-intl/server", () => ({
  setRequestLocale: jest.fn((locale: "en" | "fr") => {
    mockRequest.locale = locale;
  }),
  getTranslations: jest.fn(async (namespace: keyof Messages) =>
    createTranslator({
      locale: mockRequest.locale,
      messages: mockRequest.locale === "fr" ? fr : en,
      namespace,
      onError: (error: Error) => {
        throw error;
      },
    }),
  ),
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => "/",
}));

// The chrome reaches for the session and is not under test. Each stand-in is
// a landmark of its own kind, so a <main> that swallowed one would show.
jest.mock("@/components/ui/Header", () => ({
  Header: () => <nav aria-label="Site" />,
}));
jest.mock("@/components/ui/AuthHeader", () => ({
  AuthHeader: () => <nav aria-label="Site" />,
}));
jest.mock("@/components/ui/Footer", () => ({
  __esModule: true,
  default: () => <footer />,
}));

const catalogue = (locale: Locale) => (locale === "fr" ? fr : en);

/** The one <main> on the screen, checked to be the skip link's target. */
function landmark(): HTMLElement {
  const main = screen.getByRole("main");
  expect(main).toHaveAttribute("id", "main-content");
  return main;
}

beforeEach(() => {
  mockRequest.locale = "en";
});

describe.each(["en", "fr"] as const)("/about (%s)", (locale) => {
  it("has the landmark the skip link points at, holding the page and not the navigation", () => {
    renderWithIntl(<AboutPage />, { locale });

    const main = landmark();
    expect(
      within(main).getByRole("heading", { level: 1 }),
    ).toHaveTextContent(catalogue(locale).About.headingBrand);
    expect(within(main).queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("navigation")).toBeInTheDocument();
    expect(main.querySelector("footer")).toBeNull();
  });

  it("lets the closing button wrap rather than push the page sideways", () => {
    renderWithIntl(<AboutPage />, { locale });

    const button = screen.getByRole("link", {
      name: catalogue(locale).About.ctaButton,
    });
    expect(button).not.toHaveClass("whitespace-nowrap");
    // Two lines of label in a pill read centred, and the arrow keeps its
    // size beside them.
    expect(button).toHaveClass("text-center");
    expect(button.querySelector("svg")).toHaveClass("shrink-0");
  });
});

describe.each(["en", "fr"] as const)("/faq (%s)", (locale) => {
  it("has the landmark the skip link points at, holding the page and not the navigation", async () => {
    const page = await FaqPage({ params: Promise.resolve({ locale }) });
    renderWithIntl(page, { locale });

    const main = landmark();
    expect(
      within(main).getByRole("heading", { level: 1 }),
    ).toHaveTextContent(catalogue(locale).Faq.headingPrefix);
    // Every question is inside it, not only the hero.
    expect(
      within(main).getAllByRole("heading", { level: 3 }).length,
    ).toBeGreaterThan(3);
    expect(within(main).queryByRole("navigation")).toBeNull();
    expect(main.querySelector("footer")).toBeNull();
  });
});

describe.each(["en", "fr"] as const)("the 404 screen (%s)", (locale) => {
  it("has the landmark the skip link points at", () => {
    renderWithIntl(<NotFound />, { locale });

    const main = landmark();
    expect(
      within(main).getByRole("heading", { level: 2 }),
    ).toHaveTextContent(catalogue(locale).Errors.notFoundHeading);
    expect(within(main).queryByRole("navigation")).toBeNull();
  });

  it("sets the numeral a step smaller on a phone", () => {
    renderWithIntl(<NotFound />, { locale });

    const numeral = screen.getByRole("heading", { level: 1, name: "404" });
    expect(numeral).toHaveClass("text-8xl", "sm:text-9xl");
    expect(numeral).not.toHaveClass("text-9xl");
  });
});
