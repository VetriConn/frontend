/**
 * What a rendered screen gives its reader, as text a test can search.
 *
 * For the tests that render a translated screen in French and assert that no
 * English is left on it. Two screens do that, the job page and the
 * application form, and each is checked the same way: against every plain
 * string its own catalogue namespace holds in English.
 *
 * Lives in test-utils/ for the reason renderWithIntl does: every file under
 * __tests__ is collected as a suite.
 */

/** The attributes whose value is read out, or shown, as copy. */
const COPY_ATTRIBUTES = ["aria-label", "placeholder", "title", "alt"];

/**
 * Everything a reader, sighted or not, is given: the text, and the attributes
 * that are read out or shown in its place.
 *
 * One line per text node, not `container.textContent`: that runs neighbouring
 * elements together ("Posted Jan 2, 2027About This Role"), and a phrase glued
 * to its neighbour is not found as a whole word.
 *
 * Pass `document.body` for a screen that opens a menu or a calendar, since
 * those are drawn outside the component's own element.
 */
export function readableCopy(container: HTMLElement): string {
  const lines: string[] = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    lines.push(node.textContent ?? "");
  }
  for (const attribute of COPY_ATTRIBUTES) {
    for (const el of container.querySelectorAll(`[${attribute}]`)) {
      lines.push(el.getAttribute(attribute) ?? "");
    }
  }
  return lines.join("\n");
}

/** The phrase as a whole word, so "Pay" is not found inside "Payroll". */
export function containsPhrase(haystack: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<!\\p{L})${escaped}(?!\\p{L})`, "u").test(haystack);
}
