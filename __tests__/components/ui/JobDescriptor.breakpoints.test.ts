/**
 * The public job page keeps its responsive classes on one breakpoint family.
 *
 * `md:` is min-width 48rem. The `tablet:` variant in app/globals.css is
 * max-width 48em. Those are not complements: at a viewport exactly 768px
 * wide, an iPad in portrait, both match.
 *
 * On one element that is harmless, because the custom variant is emitted
 * later and wins. It breaks when the two sit on different elements. The
 * two-column row here switched to a row on `md:` while its sidebar went
 * full width on `tablet:` and could not shrink. Measured in a browser at
 * 768px: the details column was 0px wide, the title was 0px wide, the Job
 * Summary card was 736px wide and lay over the title, and the page scrolled
 * sideways by 16px. At 767px and 769px the page was fine, which is why
 * nobody saw it.
 *
 * jsdom has no layout and does not evaluate media queries, so the
 * measurement cannot be repeated here. What can be checked is the cause:
 * this file uses `md:` throughout and has no `tablet:` utility for a
 * sibling to disagree with.
 */
import fs from "fs";
import path from "path";

const SOURCE = fs.readFileSync(
  path.resolve(__dirname, "../../../components/ui/JobDescriptor.tsx"),
  "utf8",
);

/** A `tablet:` utility, as opposed to the word followed by a colon in prose. */
const TABLET_UTILITY = /(?<![\w-])tablet:[a-z[-][\w[\]/.%-]*/g;

describe("JobDescriptor breakpoints", () => {
  it("has no tablet: utility to clash with an md: switch at 768px", () => {
    expect(SOURCE.match(TABLET_UTILITY) ?? []).toEqual([]);
  });

  it("sizes the sidebar on the family that switches the columns", () => {
    expect(SOURCE).toContain("flex flex-col md:flex-row");
    expect(SOURCE).toContain("w-full md:w-80 shrink-0");
  });
});
