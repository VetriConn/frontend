/**
 * Whether a public nav item is the one the reader is inside.
 *
 * The header lit an item only on an exact path match, which was true for a
 * site whose sections were one page each and stopped being true twice over.
 * A job's own page left Jobs dark. And once events and news moved under
 * Community in the navigation without moving their URLs
 * (../backend/docs/events-and-news/03-decisions.txt D14), /news and /events
 * lit nothing at all, on the two pages where the header is the only signal
 * that they belong to Community.
 *
 * `pathname` is the locale-free path next-intl's usePathname returns, so
 * these are compared against "/jobs", never "/fr/jobs".
 */

/**
 * Sections that sit under a nav item without sharing its URL.
 *
 * Community is the only one: its lists kept /events and /news when they were
 * grouped under it. A list that joins the hub joins this line.
 */
const NAV_SECTIONS: Record<string, readonly string[]> = {
  "/community": ["/community", "/events", "/news"],
};

export function isNavItemActive(pathname: string, href: string): boolean {
  // Home is a prefix of everything, so it is active only on itself.
  if (href === "/") return pathname === "/";
  const roots = NAV_SECTIONS[href] ?? [href];
  return roots.some(
    (root) => pathname === root || pathname.startsWith(`${root}/`),
  );
}
