/**
 * Every public screen has the landmark the skip link points at.
 *
 * components/layout/RootShell puts "Skip to main content" first in the tab
 * order of every page, and it links to #main-content. Nothing in the shared
 * layout renders that id: each screen brings its own <main id="main-content">.
 * That is a convention, and a convention with nothing enforcing it is how
 * /about and /faq shipped with no <main> at all, in both languages, so the
 * link did nothing and a keyboard user had to walk the whole navigation on
 * every visit (WCAG 2.4.1, Bypass Blocks).
 *
 * This walks the files instead of rendering them, on purpose. A test that
 * rendered a list of pages would cover the pages somebody remembered to list,
 * which is the failure it is meant to stop. Reading the directory means a
 * screen added next month is checked without anybody touching this file.
 *
 * What counts as having the landmark: the screen's own source holds a
 * <main id="main-content">, or a component it imports does (sign-up,
 * forgot-password and reset-password keep theirs inside the screen
 * component). Imports are followed through the project's own .tsx files.
 */
import fs from "fs";
import path from "path";

const ROOT = path.resolve(__dirname, "..", "..");
const PUBLIC_TREE = path.join(ROOT, "app", "[locale]");

/**
 * The files Next renders as a whole screen under the skip link. loading.tsx
 * is left out: it is a placeholder that is replaced within moments, and what
 * a reader settles on is one of these.
 */
const SCREEN_FILES = new Set(["page.tsx", "not-found.tsx", "error.tsx"]);

/** The site navigation components. None of them belongs inside <main>. */
const NAVIGATION = /<(Header|AuthHeader|DashboardNavbar)\b/;

function screensUnder(directory: string): string[] {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) return screensUnder(full);
      return SCREEN_FILES.has(entry.name) ? [full] : [];
    })
    .sort();
}

interface MainElement {
  /** The opening tag, attributes and all. */
  tag: string;
  /** Everything between the opening tag and its </main>. */
  body: string;
}

/**
 * Every <main> in a source file.
 *
 * The opening tag is read to its real end rather than to the first ">",
 * because a class name may hold one ("[&>div]:mb-0") and so may an arrow
 * function in an attribute.
 */
function mainElements(source: string): MainElement[] {
  const found: MainElement[] = [];
  const opening = /<main(?=[\s>])/g;
  let match: RegExpExecArray | null;

  while ((match = opening.exec(source)) !== null) {
    let index = match.index + match[0].length;
    let quote: string | null = null;
    let depth = 0;

    for (; index < source.length; index += 1) {
      const character = source[index];
      if (quote) {
        if (character === quote) quote = null;
      } else if (character === '"' || character === "'" || character === "`") {
        quote = character;
      } else if (character === "{") {
        depth += 1;
      } else if (character === "}") {
        depth -= 1;
      } else if (character === ">" && depth === 0) {
        break;
      }
    }

    const closing = source.indexOf("</main>", index);
    found.push({
      tag: source.slice(match.index, index + 1),
      body: source.slice(index + 1, closing === -1 ? undefined : closing),
    });
  }

  return found;
}

function landmarksIn(source: string): MainElement[] {
  return mainElements(source).filter(({ tag }) =>
    /\sid=(?:"main-content"|\{"main-content"\})/.test(tag),
  );
}

/** A project .tsx file an import names, or null for anything else. */
function resolveImport(fromFile: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) {
    base = path.join(ROOT, specifier.slice(2));
  } else if (specifier.startsWith(".")) {
    base = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return null;
  }

  const candidates = [base, `${base}.tsx`, path.join(base, "index.tsx")];
  return (
    candidates.find(
      (candidate) =>
        candidate.endsWith(".tsx") &&
        fs.existsSync(candidate) &&
        fs.statSync(candidate).isFile(),
    ) ?? null
  );
}

function importsOf(file: string, source: string): string[] {
  const specifiers = [
    ...source.matchAll(/\bfrom\s+["']([^"']+)["']/g),
    ...source.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g),
  ].map((found) => found[1]);

  return specifiers
    .map((specifier) => resolveImport(file, specifier))
    .filter((resolved): resolved is string => resolved !== null);
}

/**
 * The file that holds a screen's landmark: the screen itself, or the first
 * component in its import tree that renders one. Null when there is none.
 */
function landmarkHolder(
  file: string,
  seen: Set<string> = new Set(),
): string | null {
  if (seen.has(file)) return null;
  seen.add(file);

  const source = fs.readFileSync(file, "utf8");
  if (landmarksIn(source).length > 0) return file;

  for (const imported of importsOf(file, source)) {
    const holder = landmarkHolder(imported, seen);
    if (holder) return holder;
  }
  return null;
}

const relative = (file: string) =>
  path.relative(PUBLIC_TREE, file).split(path.sep).join("/");

const screens = screensUnder(PUBLIC_TREE);

describe("the main-content landmark on public screens", () => {
  it("finds the screens it is meant to check", () => {
    // If the walk ever comes back empty, every check below passes on
    // nothing. These four are here to stay.
    const found = screens.map(relative);
    expect(found).toEqual(
      expect.arrayContaining([
        "page.tsx",
        "about/page.tsx",
        "faq/page.tsx",
        "jobs/page.tsx",
      ]),
    );
  });

  // Every screen, with no exceptions. The job page and its apply form were
  // on a short list of known gaps while they belonged to another piece of
  // work; both have their landmark now and the list is gone.
  it.each(screens.map(relative))(
    "%s has a <main id=\"main-content\">",
    (file) => {
      expect(landmarkHolder(path.join(PUBLIC_TREE, file))).not.toBeNull();
    },
  );

  it("keeps the site navigation out of the landmark", () => {
    // A landmark that wraps the header is a skip link that lands back on the
    // first nav link and skips nothing. The home page and the three legal
    // pages did exactly that.
    const offenders = screens
      .map((file) => landmarkHolder(file))
      .filter((holder): holder is string => holder !== null)
      .filter((holder) =>
        landmarksIn(fs.readFileSync(holder, "utf8")).some(({ body }) =>
          NAVIGATION.test(body),
        ),
      )
      .map((holder) => path.relative(ROOT, holder));

    expect([...new Set(offenders)]).toEqual([]);
  });

  it("sets no minimum width in a public screen's markup", () => {
    // min-w-80 is 20rem. That is 320px only at the default text size: with
    // the site's own Large and Extra-large settings it became a 358px and a
    // 400px floor on the home and legal pages, which then scrolled sideways
    // on a phone. A floor on a page wrapper can only ever force a scrollbar.
    //
    // min-w-0 is the opposite, a floor removed, and stays allowed. Comments
    // are dropped first: the pages that lost the class say so in one.
    const withoutComments = (source: string) =>
      source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

    const offenders = screens
      .filter((file) =>
        /\bmin-w-(?!0\b)/.test(withoutComments(fs.readFileSync(file, "utf8"))),
      )
      .map(relative);

    expect(offenders).toEqual([]);
  });
});
