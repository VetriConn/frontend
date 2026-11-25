import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

/**
 * Only the public, translated tree goes through locale handling.
 *
 * The exclusions are load-bearing, not tidiness. Middleware runs before the
 * permanent redirects in next.config.ts, and those redirects match literal
 * paths such as `/dashboard/employer/inbox`. If this middleware prefixed a
 * locale onto a dashboard URL first, the redirect source would no longer
 * match and the link would 404 - and those links are sitting in emails that
 * have already been delivered and in backend notification payloads.
 *
 * So `dashboard`, `admin`, `auth`, `companies` and `accept-admin-invite` are
 * left entirely alone: they render in English from app/(unlocalized) and
 * their URLs are byte-for-byte what they were.
 *
 * `api`, `_next` and `_vercel` are framework paths, and the trailing
 * `.*\..*` clause excludes anything with a dot in it, which is how static
 * files in /public (logo.svg, og-image.png, badge.svg) escape the rewrite.
 */
export const config = {
  matcher: [
    "/((?!api|_next|_vercel|dashboard|admin|auth|companies|accept-admin-invite|.*\\..*).*)",
  ],
};
