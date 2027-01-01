import type { UserProfile } from "@/types/api";

/**
 * Read-only check used to gate UI surfaces. Server-side authorization is
 * still the real boundary — never trust this for security decisions.
 */
export function isSuperAdmin(
  profile: UserProfile | null | undefined,
): boolean {
  if (!profile || profile.role !== "admin") return false;
  return Boolean(profile.is_super_admin);
}

type AdminRole = "super_admin" | "reviewer" | "moderator" | "billing";

/**
 * Which console surfaces each tier can act on, mirroring the backend's
 * per-action matrix (config/permissions.ts). UI gating only - the server
 * still authorizes every action. Before this every tier saw every queue,
 * got 403s, and the pages rendered confident false-empty states over them.
 *
 * Each key is the ROOT of a surface and covers everything under it, so
 * "/admin/users" also decides "/admin/users/<id>" and "/admin/team" decides
 * "/admin/team/audit-log". A route that is absent here is open to every
 * admin: the dashboard, notifications and the admin's own settings.
 */
const SURFACE_TIERS: Record<string, AdminRole[]> = {
  "/admin/jobs": ["super_admin", "reviewer"],
  "/admin/companies": ["super_admin", "reviewer"],
  "/admin/users": ["super_admin", "moderator"],
  "/admin/reports": ["super_admin", "reviewer", "moderator"],
  "/admin/community": ["super_admin", "moderator"],
  // Mirrors the event.manage permission, which the backend grants to
  // super_admin and moderator (eventRouter.ts's requireAdmin list).
  "/admin/events": ["super_admin", "moderator"],
  /*
    Mirrors content.moderate, which newsRouter.ts's admin list and visibility
    routes require of super_admin and moderator.

    Deliberately NOT widened to reviewer. A reviewer does hold news.fetch,
    the permission behind "Fetch headlines now", but letting them in for the
    sake of that one button would hand them a moderation table whose every
    row action answers 403, which is the exact state this map was written to
    end. Both tiers listed here hold news.fetch as well, so everybody who can
    open the screen can use the button on it.
  */
  "/admin/news": ["super_admin", "moderator"],
  "/admin/support": ["super_admin", "reviewer", "moderator", "billing"],
  "/admin/team": ["super_admin"],
  // Mirrors analytics.view, which the backend grants to super_admin alone.
  "/admin/telemetry": ["super_admin"],
};

/**
 * The tiers for the surface a path belongs to, or undefined for a route every
 * admin may open.
 *
 * Matched on whole path segments, so "/admin/users/42" belongs to
 * "/admin/users" and "/admin/jobsboard" would not belong to "/admin/jobs".
 * A query string or fragment is ignored: "/admin/jobs?job=42" is still the
 * jobs surface. The longest root wins, so a narrower entry added under an
 * existing one decides its own sub-tree whatever order the map lists them in.
 */
function surfaceTiersFor(href: string): AdminRole[] | undefined {
  const path = href.split(/[?#]/)[0];
  const root = Object.keys(SURFACE_TIERS)
    .filter((surface) => path === surface || path.startsWith(`${surface}/`))
    .sort((a, b) => b.length - a.length)[0];
  return root ? SURFACE_TIERS[root] : undefined;
}

function adminRoleOf(
  profile: UserProfile | null | undefined,
): AdminRole | undefined {
  if (!profile || profile.role !== "admin") return undefined;
  return profile.admin_role ?? (profile.is_super_admin ? "super_admin" : undefined);
}

/**
 * Whether this admin's tier can use the console screen at `href`.
 *
 * One answer for every place that needs it: the sidebar, the links in the
 * dashboard body, and the guard in the admin layout that replaces a screen
 * the tier cannot use. `href` may be a full pathname, sub-route included.
 */
export function canSeeAdminSurface(
  profile: UserProfile | null | undefined,
  href: string,
): boolean {
  const tiers = surfaceTiersFor(href);
  if (!tiers) return true; // dashboard, notifications, settings: every admin
  const role = adminRoleOf(profile);
  return !!role && tiers.includes(role);
}
