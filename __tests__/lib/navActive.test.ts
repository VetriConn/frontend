/**
 * Which header item is lit.
 *
 * Events and news were grouped under Community in the navigation without
 * moving their URLs. The header lit an item only on an exact path match, so
 * on /news and /events nothing was lit at all: the two pages where the header
 * is the only thing telling a reader they are inside Community.
 */
import { isNavItemActive } from "@/lib/nav-active";

describe("isNavItemActive", () => {
  it("lights Community on the hub and on both lists it holds", () => {
    for (const path of ["/community", "/events", "/news"]) {
      expect(isNavItemActive(path, "/community")).toBe(true);
    }
  });

  it("keeps Community lit on an event's own page", () => {
    expect(isNavItemActive("/events/65f0c1", "/community")).toBe(true);
  });

  it("keeps Jobs lit on a job's own page, which it was not", () => {
    expect(isNavItemActive("/jobs", "/jobs")).toBe(true);
    expect(isNavItemActive("/jobs/65f0c1", "/jobs")).toBe(true);
  });

  it("lights Home on the home page only, though it prefixes every path", () => {
    expect(isNavItemActive("/", "/")).toBe(true);
    expect(isNavItemActive("/jobs", "/")).toBe(false);
    expect(isNavItemActive("/community", "/")).toBe(false);
  });

  it("does not light an item for a path that merely starts with the same letters", () => {
    // "/newsletter" is not under "/news", and "/jobs-fair" is not under "/jobs".
    expect(isNavItemActive("/newsletter", "/community")).toBe(false);
    expect(isNavItemActive("/jobs-fair", "/jobs")).toBe(false);
  });

  it("lights exactly one item on each page that has one", () => {
    const items = ["/", "/jobs", "/community", "/about", "/faq"];
    for (const path of ["/", "/jobs", "/jobs/1", "/community", "/events", "/events/1", "/news", "/about", "/faq"]) {
      expect(items.filter((href) => isNavItemActive(path, href))).toHaveLength(1);
    }
  });
});
