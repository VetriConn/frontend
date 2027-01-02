/**
 * No words typed straight into a component.
 *
 * The catalogue tests see a key that is missing or untranslated. They cannot
 * see a sentence that never reached a catalogue, which is how a French reader
 * came to meet "About This Role" and an English password rule on a page
 * everybody had checked. So this parses every component and page and fails on
 * text between tags, and on a literal given to an attribute or a toast field
 * a person reads.
 */
import fs from "fs";
import path from "path";
import ts from "typescript";

const ROOT = path.resolve(__dirname, "..", "..");

/** Attributes and object fields whose value is read by a person. */
const READ_BY_A_PERSON = new Set([
  "aria-label",
  "aria-description",
  "title",
  "placeholder",
  "alt",
  "label",
  "description",
  "helperText",
  "subtitle",
  "heading",
  "confirmLabel",
  "cancelLabel",
  "emptyText",
]);

/** The same in both languages, or not language at all. */
const ALLOWED = new Set([
  "Vetriconn",
  "Ottawa",
  "Jordan Lee",
  "richmonda@vetriconn.ca",
  "Aa",
  "PDF",
  "DOCX",
  "XXXX-XXXX-XXXX",
]);

/** The one page that renders without a provider; its table has both languages. */
const EXEMPT = new Set(["app/global-error.tsx"]);

function inlineCopy(fileName: string, source: string): string[] {
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const found: string[] = [];

  const report = (node: ts.Node, text: string) => {
    // Entities ("&larr;") and punctuation are not words.
    const words = text.replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
    if (!/[A-Za-z]{2,}/.test(words) || ALLOWED.has(words)) return;
    const { line } = file.getLineAndCharacterOfPosition(node.getStart());
    found.push(`${fileName}:${line + 1} ${words}`);
  };

  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      report(node, node.text);
    } else if (
      (ts.isJsxAttribute(node) || ts.isPropertyAssignment(node)) &&
      READ_BY_A_PERSON.has(node.name.getText().replace(/["']/g, "")) &&
      node.initializer &&
      ts.isStringLiteralLike(node.initializer) &&
      // A capital or a space. "label: salaryMin" is a key, not a word.
      /^[A-Z]|\s/.test(node.initializer.text)
    ) {
      report(node, node.initializer.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

function componentFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return componentFiles(full);
    return entry.name.endsWith(".tsx") && !entry.name.includes(".stories.")
      ? [full]
      : [];
  });
}

describe("words typed into a component", () => {
  const files = ["app", "components"].flatMap((dir) =>
    componentFiles(path.join(ROOT, dir)),
  );

  it("reads the whole app", () => {
    const names = files.map((file) => path.relative(ROOT, file));
    expect(names).toContain("components/pages/dashboard/settings/AccountSettings.tsx");
    expect(names).toContain("components/pages/admin/AdminTeam.tsx");
    expect(names).toContain("components/ui/JobDescriptor.tsx");
  });

  it("finds none", () => {
    const found = files.flatMap((file) => {
      const name = path.relative(ROOT, file);
      return EXEMPT.has(name)
        ? []
        : inlineCopy(name, fs.readFileSync(file, "utf8"));
    });
    expect(found).toEqual([]);
  });

  it("would notice each kind", () => {
    const sample = `
      const C = () => {
        showToast({ type: "error", title: "Update failed" });
        return <div><h2>About This Role</h2><input placeholder="Search jobs" /></div>;
      };`;
    expect(inlineCopy("sample.tsx", sample)).toEqual([
      "sample.tsx:3 Update failed",
      "sample.tsx:4 About This Role",
      "sample.tsx:4 Search jobs",
    ]);
  });
});
