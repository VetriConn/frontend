/**
 * A public page may not ask for copy it is not sent.
 *
 * Every message a provider holds travels with the page, so the public layout
 * leaves out App and Admin, the signed-in product's copy
 * (app/[locale]/layout.tsx), and the dashboard's leaves out Admin. A shared
 * component that reads one of them type-checks, passes its own test, which
 * renders with the whole catalogue, and then shows a raw key to a visitor.
 *
 * So this walks the import tree from each side and fails any file in it that
 * names a namespace that side does not have.
 */
import fs from "fs";
import path from "path";

const ROOT = path.resolve(__dirname, "..", "..");

/**
 * The apply page draws the dashboard's navigation above a public form, and
 * its own layout adds App for it.
 */
const APPLY_PAGE = path.join(ROOT, "app", "[locale]", "jobs", "[id]", "apply");

function sourceFilesUnder(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFilesUnder(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

/** A project source file an import names, or null for a package. */
function resolveImport(fromFile: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) {
    base = path.join(ROOT, specifier.slice(2));
  } else if (specifier.startsWith(".")) {
    base = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return null;
  }
  const candidates = [
    base,
    `${base}.tsx`,
    `${base}.ts`,
    path.join(base, "index.tsx"),
    path.join(base, "index.ts"),
  ];
  return (
    candidates.find(
      (candidate) =>
        /\.tsx?$/.test(candidate) &&
        fs.existsSync(candidate) &&
        fs.statSync(candidate).isFile(),
    ) ?? null
  );
}

function importsOf(file: string, source: string): string[] {
  // A type is gone by the time a page runs, so it brings no copy with it.
  const runtime = source.replace(
    /\b(?:import|export)\s+type\b[^;]*?from\s+["'][^"']+["'];?/g,
    "",
  );
  return [
    ...runtime.matchAll(/\bfrom\s+["']([^"']+)["']/g),
    // A module pulled in for its side effects only: `import "./x"`.
    ...runtime.matchAll(/\bimport\s+["']([^"']+)["']/g),
    ...runtime.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g),
  ]
    .map((found) => resolveImport(file, found[1]))
    .filter((resolved): resolved is string => resolved !== null);
}

/** Every project file these pages can pull in, themselves included. */
function reachableFrom(roots: string[]): string[] {
  const seen = new Set<string>();
  const queue = [...roots];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    // The catalogues name every namespace, being where they are defined.
    if (seen.has(file) || file.startsWith(path.join(ROOT, "messages"))) continue;
    seen.add(file);
    queue.push(...importsOf(file, fs.readFileSync(file, "utf8")));
  }
  return [...seen].sort();
}

const relative = (file: string) =>
  path.relative(ROOT, file).split(path.sep).join("/");

/** useTranslations("App.nav"), getTranslations({ namespace: "Admin.x" }). */
const names = (namespace: string) =>
  new RegExp(`["'\`]${namespace}(?:\\.[\\w.]+)?["'\`]`);

const offenders = (files: string[], namespace: string) =>
  files
    .filter((file) => names(namespace).test(fs.readFileSync(file, "utf8")))
    .map(relative);

const publicFiles = reachableFrom(
  sourceFilesUnder(path.join(ROOT, "app", "[locale]")).filter(
    (file) => !file.startsWith(APPLY_PAGE),
  ),
);
const memberFiles = reachableFrom([
  ...sourceFilesUnder(path.join(ROOT, "app", "(unlocalized)", "dashboard")),
  ...sourceFilesUnder(path.join(ROOT, "app", "(unlocalized)", "auth")),
  ...sourceFilesUnder(path.join(ROOT, "app", "(unlocalized)", "companies")),
  ...sourceFilesUnder(APPLY_PAGE),
]);

describe("copy a page is not sent", () => {
  it("walks trees that hold the pages and the components they draw", () => {
    expect(publicFiles.map(relative)).toEqual(
      expect.arrayContaining([
        "app/[locale]/jobs/page.tsx",
        "components/ui/JobDescriptor.tsx",
        "components/pages/auth/SignIn.tsx",
      ]),
    );
    expect(memberFiles.map(relative)).toEqual(
      expect.arrayContaining([
        "components/ui/DashboardNavbar.tsx",
        "components/pages/dashboard/settings/AccountSettings.tsx",
      ]),
    );
  });

  it("public pages name neither App nor Admin", () => {
    expect(offenders(publicFiles, "App")).toEqual([]);
    expect(offenders(publicFiles, "Admin")).toEqual([]);
  });

  it("members' pages do not name Admin", () => {
    expect(offenders(memberFiles, "Admin")).toEqual([]);
  });

  it("would notice one", () => {
    expect(names("App").test('useTranslations("App.nav")')).toBe(true);
    expect(names("App").test('getTranslations({ namespace: "App.nav" })')).toBe(true);
    expect(names("App").test('"Application"')).toBe(false);
  });
});
