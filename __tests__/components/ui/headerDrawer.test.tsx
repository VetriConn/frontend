/**
 * The public header holds its drawer until the desktop row fits.
 *
 * The row is one line that cannot wrap. How wide it is depends on the
 * language (the French labels are longer) and on the site's own text-size
 * setting, which scales the root font. One breakpoint served all six
 * combinations and was right for one of them, English at the default size.
 * In the other five the row was wider than the screen between 1061px and the
 * width it needs, so every public page scrolled sideways.
 *
 * The fix has four parts, and jsdom has no layout, so each is asserted as
 * the thing that does the work:
 *
 *  - components/ui/Header.tsx names its language in data-nav-row and writes
 *    every responsive class with the `nav-drawer:` variant.
 *  - The text size in force is named in data-text-size on <html>, by the
 *    script that runs before first paint and by the provider after it.
 *  - app/globals.css gives the variant one threshold per language and size.
 *  - The links' own drawer styling (the row mark in place of the brush
 *    stroke) reaches them through that variant too, so it cannot switch at
 *    a different width from the drawer it belongs to.
 *
 * The widths below were measured in a browser on the rendered header, at a
 * 16px default, through the real text-size setting. They are the narrowest
 * screen each row does not scroll on. If a label changes, measure again and
 * change the number here with the threshold.
 */
import fs from "fs";
import path from "path";
import { act, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { Header } from "@/components/ui/Header";
import {
  AccessibilityProvider,
  useAccessibility,
  type TextSize,
} from "@/hooks/useAccessibility";
import { locales, type Locale } from "@/i18n/routing";
import en from "@/messages/en";
import fr from "@/messages/fr";

jest.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
  usePathname: () => "/",
}));

jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ userProfile: null, isLoading: false, isError: false }),
}));

// Reads the query string and is not under test.
jest.mock("@/components/ui/LanguageSwitcher", () => ({
  LanguageSwitcher: () => null,
}));

const ROOT = path.resolve(__dirname, "..", "..", "..");
const STORAGE_KEY = "vetriconn-accessibility";
const TEXT_SIZES: TextSize[] = ["normal", "large", "extra-large"];
const rowName = (locale: Locale, textSize: TextSize) => `${locale}-${textSize}`;

/** The narrowest screen each row does not scroll on, in px, as measured. */
const NARROWEST_FIT: Record<string, number> = {
  "en-normal": 1015,
  "en-large": 1115,
  "en-extra-large": 1224,
  "fr-normal": 1165,
  "fr-large": 1283,
  "fr-extra-large": 1411,
};

/**
 * What a threshold has to leave beyond that width. A media query counts a
 * classic scrollbar (about 17px) as part of the screen and the layout does
 * not, so a row shown at exactly its narrowest fit still scrolls on a
 * browser that draws one.
 */
const HEADROOM = 24;
/** How far above its need a threshold may sit before it is taking the row
 *  away from screens the row fits. */
const SLACK = 16;

const BROWSER_DEFAULT_FONT = 16;

const source = (...segments: string[]) =>
  fs.readFileSync(path.join(ROOT, ...segments), "utf8");

const css = source("app", "globals.css");
const headerSource = source("components", "ui", "Header.tsx");

function renderHeader(locale: Locale) {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "fr" ? fr : en}
      timeZone="America/Toronto"
    >
      <Header />
    </NextIntlClientProvider>,
  );
}

const saveTextSize = (textSize: TextSize) =>
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ textSize, highContrast: false }),
  );

/** What the page says about the text size in force. */
const textSizeOnPage = () => ({
  name: document.documentElement.getAttribute("data-text-size"),
  fontSize: document.documentElement.style.fontSize,
});

/** The script RootShell runs in <head>, before anything is painted. */
function prePaintScript(): string {
  const found = source("components", "layout", "RootShell.tsx").match(
    /__html: `(\(function\(\)\{[\s\S]*?\}\)\(\);)`/,
  );
  if (!found) throw new Error("no pre-paint script in RootShell.tsx");
  return found[1];
}

/** `@custom-variant <name> (@media (max-width: <n>em));` as px. */
function singleThreshold(name: string): number {
  const found = css.match(
    new RegExp(
      `@custom-variant ${name} \\(@media \\(max-width: ([\\d.]+)em\\)\\);`,
    ),
  );
  if (!found) throw new Error(`no single-rule variant named ${name}`);
  return Number(found[1]) * BROWSER_DEFAULT_FONT;
}

/**
 * The `nav-drawer` variant as its rules: the threshold every row gets, and
 * the wider one each named row gets. A rule that names no text size is the
 * default size.
 */
function navDrawerThresholds(): { base: number; rows: Record<string, number> } {
  const start = css.indexOf("@custom-variant nav-drawer {");
  if (start === -1) throw new Error("no nav-drawer variant in globals.css");
  // The block ends at the first line that closes it at column zero.
  const block = css.slice(start, css.indexOf("\n}\n", start));

  const rows: Record<string, number> = {};
  let base: number | null = null;
  const rule =
    /@media \(max-width: ([\d.]+)em\) \{\s*(?:&:where\((?::root\[data-text-size="([^"]+)"\] )?\[data-nav-row="([^"]+)"\] \*\) \{\s*@slot;\s*\}|@slot;)\s*\}/g;
  let rules = 0;
  for (const [, em, textSize, language] of block.matchAll(rule)) {
    rules += 1;
    const px = Number(em) * BROWSER_DEFAULT_FONT;
    if (language) rows[`${language}-${textSize ?? "normal"}`] = px;
    else base = px;
  }
  // Every @media in the block was understood; none was skipped unread.
  expect(rules).toBe(block.split("@media").length - 1);
  if (base === null) throw new Error("nav-drawer has no rule for every row");
  return { base, rows };
}

/** The stylesheet without its comments, which quote rules they describe. */
const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");

/** The body of the block whose opening brace is the first one from `from`. */
function blockFrom(from: number): string {
  const open = rules.indexOf("{", from);
  let depth = 0;
  for (let at = open; at < rules.length; at += 1) {
    if (rules[at] === "{") depth += 1;
    if (rules[at] === "}") depth -= 1;
    if (depth === 0) return rules.slice(open + 1, at);
  }
  throw new Error("unclosed block in globals.css");
}

/** Every media query in the stylesheet that asks about the width. */
function widthQueries(): string[] {
  return [...rules.matchAll(/@media[^{]*width[^{]*\{/g)].map((found) =>
    blockFrom(found.index),
  );
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-text-size");
  document.documentElement.style.removeProperty("font-size");
});

describe("the public header's row", () => {
  it.each(locales)("names its language, %s, on the server's own render", (locale) => {
    // No effect and no saved setting is involved: the attribute is in the
    // first HTML the reader is sent, so the stylesheet can act on it before
    // the page has hydrated.
    renderHeader(locale);

    expect(screen.getByRole("navigation")).toHaveAttribute(
      "data-nav-row",
      locale,
    );
  });

  it("switches between row and drawer with nav-drawer classes only", () => {
    // One `mobile:` class left in this file would switch at the site-wide
    // breakpoint while the rest waited for the row's own, and the header
    // would be half a row and half a drawer in between.
    expect(headerSource).not.toMatch(/(?<![\w-])(?:mobile|tablet):/);

    renderHeader("fr");
    const nav = screen.getByRole("navigation");
    const desktopRow = screen.getAllByText("Emplois")[0].parentElement;
    expect(nav).toContainElement(desktopRow);
    expect(desktopRow).toHaveClass("nav-drawer:hidden");
    expect(
      screen.getByRole("button", { name: fr.Nav.toggleMenu }),
    ).toHaveClass("hidden", "nav-drawer:block");
  });
});

describe("the text size, named on <html>", () => {
  it.each(TEXT_SIZES)("is written before first paint for %s", (textSize) => {
    saveTextSize(textSize);

    // The script as the browser runs it, from the source it is shipped in.
    new Function(prePaintScript())();

    expect(textSizeOnPage().name).toBe(
      textSize === "normal" ? null : textSize,
    );
  });

  it.each(TEXT_SIZES)(
    "is written by the provider exactly as the script wrote it, for %s",
    async (textSize) => {
      saveTextSize(textSize);
      new Function(prePaintScript())();
      const beforePaint = textSizeOnPage();
      document.documentElement.removeAttribute("data-text-size");
      document.documentElement.style.removeProperty("font-size");

      render(
        <AccessibilityProvider>
          <span />
        </AccessibilityProvider>,
      );

      // Two copies of one rule, in two files. If they disagree, the header
      // is drawn one way and redrawn the other once the page has hydrated.
      await waitFor(() => expect(textSizeOnPage()).toEqual(beforePaint));
    },
  );

  it("follows the setting when the reader changes it, and is gone at the default", async () => {
    let setTextSize: (size: TextSize) => void = () => {};
    const Setting = () => {
      setTextSize = useAccessibility().setTextSize;
      return null;
    };
    render(
      <AccessibilityProvider>
        <Setting />
      </AccessibilityProvider>,
    );

    act(() => setTextSize("extra-large"));
    await waitFor(() => expect(textSizeOnPage().name).toBe("extra-large"));

    act(() => setTextSize("normal"));
    await waitFor(() => expect(textSizeOnPage().name).toBeNull());
  });
});

describe("the nav-drawer thresholds", () => {
  const { base, rows } = navDrawerThresholds();

  it("leaves English at the default text size where it always crossed over", () => {
    expect(base).toBe(singleThreshold("mobile"));
    expect(rows).not.toHaveProperty("en-normal");
    expect(base).toBeGreaterThanOrEqual(NARROWEST_FIT["en-normal"] + HEADROOM);
  });

  it("has a threshold for every other row the header can draw", () => {
    const drawn = locales
      .flatMap((locale) => TEXT_SIZES.map((size) => rowName(locale, size)))
      .filter((row) => row !== "en-normal");

    expect(Object.keys(rows).sort()).toEqual(drawn.sort());
  });

  it.each(Object.keys(NARROWEST_FIT).filter((row) => row !== "en-normal"))(
    "holds the drawer for %s until the row fits, and no longer",
    (row) => {
      const need = NARROWEST_FIT[row] + HEADROOM;

      // Never the row on a screen it does not fit.
      expect(rows[row]).toBeGreaterThanOrEqual(need);
      // And the row back as soon as it does.
      expect(rows[row]).toBeLessThanOrEqual(need + SLACK);
      // Wider than the site-wide breakpoint, or the rule does nothing.
      expect(rows[row]).toBeGreaterThan(base);
    },
  );

  it.each(locales)(
    "widens with the text size in %s, so a rule for a smaller size never outlasts a larger one",
    (locale) => {
      // The rule for a language at the default size also matches at Large
      // and Extra-large, because it names no size. That is only safe while
      // each larger size has the wider threshold.
      const byName = (size: TextSize) =>
        rows[rowName(locale, size)] ?? base;

      expect(byName("large")).toBeGreaterThan(byName("normal"));
      expect(byName("extra-large")).toBeGreaterThan(byName("large"));
    },
  );
});


describe("the drawer rows' mark", () => {
  // In the drawer a link is a full-width row. The desktop brush stroke is as
  // wide as its link, so on a row it is a bar across the whole screen; rows
  // carry a short leading bar instead. That swap was keyed to the site-wide
  // breakpoint in a media query of its own, and when the drawer gained its
  // wider thresholds the swap stayed behind: French at 1180px opened a
  // drawer of rows that still drew the desktop stroke.
  const ROW_MARK = "nav-drawer:nav-brush-row";

  it.each(locales)(
    "reaches every link that draws the brush stroke through nav-drawer, in %s",
    (locale) => {
      renderHeader(locale);

      const links = [...document.querySelectorAll(".nav-brush")];
      // Six in the desktop row and the same six in the drawer.
      expect(links).toHaveLength(12);
      for (const link of links) expect(link).toHaveClass(ROW_MARK);
    },
  );

  it("is defined once, as a utility with no width of its own", () => {
    const start = rules.indexOf("@utility nav-brush-row {");
    expect(start).not.toBe(-1);
    const utility = blockFrom(start);

    // The three things a row needs: no stroke, the label moved over, and
    // the bar it moved over for.
    expect(utility).toMatch(/&::after\s*\{\s*display: none;/);
    expect(utility).toMatch(/&\.is-active\s*\{\s*padding-left:/);
    expect(utility).toMatch(/&\.is-active::before\s*\{/);
    // When it applies is the variant's to say.
    expect(utility).not.toContain("@media");
  });

  it("leaves no width in the stylesheet that restyles the links by itself", () => {
    // A second list of thresholds is a second thing to keep in step with
    // the variant, and it was the one that fell behind.
    const queries = widthQueries();

    // The search finds width queries at all: the variant's own are six.
    expect(queries.length).toBeGreaterThanOrEqual(6);
    for (const query of queries) expect(query).not.toContain("nav-brush");
  });
});
