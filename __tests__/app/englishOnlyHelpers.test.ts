/**
 * Nothing a translated page renders may name a thing in English only.
 *
 * Two families of helpers exist side by side, on purpose. The dashboard and
 * the admin console are English by decision and read fieldLabel with the
 * *_LABELS tables, formatJobSalary, formatJobPay, VOLUNTEER_UNPAID_LABEL,
 * regionName, the two profile lists in lib/profile-options.ts and the date
 * helpers at the top of lib/date-utils.ts, which pin an English locale.
 * Every page under app/[locale] is published in both languages and reads
 * their twins, which take a translator or next-intl's formatter:
 * localizedFieldLabel, localizedJobSalary, Jobs.volunteerBadge,
 * localizedRegionName, localizedIndustryOptions, localizedExperienceLevels,
 * localizedDay and localizedCalendarDay.
 *
 * The English family type-checks perfectly on a translated page, and the
 * catalogue tests cannot see it, because the words never reach a catalogue.
 * That is how the French board came to read "Mid level / Full-time /
 * On-site" and "$22 to $26/hour" under French headings, the French sign-up
 * page to offer "Government & Public Administration", and the French
 * application form to date a stored resume "Added Jan 5, 2027".
 *
 * So this walks the import tree from every file under app/[locale] and fails
 * any file in it that uses an English-only helper. Reading the tree means a
 * page or a component added later is checked without anybody touching this
 * file. The modules that define the helpers are the one exception.
 */
import fs from "fs";
import path from "path";

const ROOT = path.resolve(__dirname, "..", "..");
const PUBLIC_TREE = path.join(ROOT, "app", "[locale]");

/** Where the English-only helpers are defined, beside their twins. */
const DEFINING_MODULES = new Set([
  "lib/job-fields.ts",
  "lib/job-display.ts",
  "lib/regions.ts",
  "lib/profile-options.ts",
]);

/** Each English-only helper, as a caller would write it. */
const ENGLISH_ONLY: { name: string; uses: RegExp }[] = [
  { name: "a *_LABELS table", uses: /\b[A-Z][A-Z_]*_LABELS\b/ },
  { name: "fieldLabel", uses: /\bfieldLabel\b/ },
  { name: "formatJobSalary", uses: /\bformatJobSalary\b/ },
  { name: "formatJobPay", uses: /\bformatJobPay\b/ },
  { name: "VOLUNTEER_UNPAID_LABEL", uses: /\bVOLUNTEER_UNPAID_LABEL\b/ },
  { name: "regionName", uses: /\bregionName\b/ },
  {
    // Matched on the import, because lib/job-fields.ts has an
    // EXPERIENCE_LEVELS of its own that is a list of codes with no names in
    // it, and a translated page may read that one.
    name: "an English profile list from lib/profile-options",
    uses: /import\s*(?:type\s*)?\{[^}]*\b(?:INDUSTRY_OPTIONS|EXPERIENCE_LEVELS)\b[^}]*\}\s*from\s*["']@\/lib\/profile-options["']/,
  },
  {
    // Matched on the import too: the sign-up wizard has a countdown helper
    // of its own that is also called formatTime, and it prints no words.
    name: "an English date helper from lib/date-utils",
    uses: /import\s*(?:type\s*)?\{[^}]*\b(?:formatRelativeTime|formatTime|formatFullDateTime|formatDate|formatDateTime|formatMonthYear|formatRange)\b[^}]*\}\s*from\s*["']@\/lib\/date-utils["']/,
  },
];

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
  return [
    ...source.matchAll(/\bfrom\s+["']([^"']+)["']/g),
    // A module pulled in for its side effects only: `import "./x"`.
    ...source.matchAll(/\bimport\s+["']([^"']+)["']/g),
    ...source.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g),
  ]
    .map((found) => resolveImport(file, found[1]))
    .filter((resolved): resolved is string => resolved !== null);
}

/** Comments explain the old defect by name, so they must not count as use. */
const withoutComments = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** Every project file a translated page can pull in, the pages included. */
function reachableFromPublicTree(): string[] {
  const seen = new Set<string>();
  const queue = sourceFilesUnder(PUBLIC_TREE);
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    queue.push(...importsOf(file, fs.readFileSync(file, "utf8")));
  }
  return [...seen].sort();
}

const relative = (file: string) =>
  path.relative(ROOT, file).split(path.sep).join("/");

const reachable = reachableFromPublicTree();

describe("English-only display helpers on translated pages", () => {
  it("walks a tree that holds the pages and the components they draw", () => {
    // If the walk ever came back short, the check below would pass on
    // nothing. These are here to stay.
    expect(reachable.map(relative)).toEqual(
      expect.arrayContaining([
        "app/[locale]/jobs/page.tsx",
        "components/ui/JobDescriptor.tsx",
        "components/pages/jobs/JobApplicationForm.tsx",
        "lib/job-display.ts",
      ]),
    );
  });

  it("are used by no file a translated page renders", () => {
    const offenders = reachable
      .filter((file) => !DEFINING_MODULES.has(relative(file)))
      .flatMap((file) => {
        const code = withoutComments(fs.readFileSync(file, "utf8"));
        return ENGLISH_ONLY.filter(({ uses }) => uses.test(code)).map(
          ({ name }) => `${relative(file)} uses ${name}`,
        );
      });

    expect(offenders).toEqual([]);
  });

  it("would notice one, so the check above is not passing on nothing", () => {
    // Three English-only surfaces that use the helpers by decision: a
    // dashboard card for the pay line, the dashboard profile for the profile
    // lists, the dashboard's drafts page for a date.
    const usedBy = (...segments: string[]) => {
      const code = withoutComments(
        fs.readFileSync(path.join(ROOT, ...segments), "utf8"),
      );
      return ENGLISH_ONLY.filter(({ uses }) => uses.test(code)).map(
        ({ name }) => name,
      );
    };

    expect(usedBy("components", "ui", "RecommendedJobs.tsx")).toContain(
      "formatJobPay",
    );
    expect(
      usedBy("app", "(unlocalized)", "dashboard", "profile", "page.tsx"),
    ).toContain("an English profile list from lib/profile-options");
    expect(
      usedBy("app", "(unlocalized)", "dashboard", "drafts", "page.tsx"),
    ).toContain("an English date helper from lib/date-utils");
  });
});
