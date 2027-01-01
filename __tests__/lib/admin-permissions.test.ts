/**
 * Unit Tests for isSuperAdmin and canSeeAdminSurface
 *
 * These are UI-gating helpers only. The tests document that isSuperAdmin
 * fails closed for every non-admin / missing-flag case, and that the surface
 * map answers for a whole sub-tree and not only for the exact href the
 * sidebar happens to link to.
 */

import { canSeeAdminSurface, isSuperAdmin } from "@/lib/admin-permissions";
import type { UserProfile } from "@/types/api";

/** Minimal profile factory. Only the fields these helpers read matter. */
const profile = (overrides: Partial<UserProfile> = {}): UserProfile =>
  ({
    full_name: "Admin User",
    email: "admin@example.com",
    role: "admin",
    ...overrides,
  }) as UserProfile;

describe("isSuperAdmin", () => {
  it("should return true for an admin with is_super_admin set", () => {
    expect(isSuperAdmin(profile({ is_super_admin: true }))).toBe(true);
  });

  it("should return false for an admin with is_super_admin false", () => {
    expect(isSuperAdmin(profile({ is_super_admin: false }))).toBe(false);
  });

  it("should return false for an admin missing the is_super_admin flag", () => {
    expect(isSuperAdmin(profile())).toBe(false);
  });

  it("should return false for a job seeker even with is_super_admin set", () => {
    expect(
      isSuperAdmin(profile({ role: "job_seeker", is_super_admin: true })),
    ).toBe(false);
  });

  it("should return false for an employer even with is_super_admin set", () => {
    expect(
      isSuperAdmin(profile({ role: "employer", is_super_admin: true })),
    ).toBe(false);
  });

  it("should return false for null", () => {
    expect(isSuperAdmin(null)).toBe(false);
  });

  it("should return false for undefined", () => {
    expect(isSuperAdmin(undefined)).toBe(false);
  });

  it("should always return a boolean, never a truthy value", () => {
    // is_super_admin is typed boolean|undefined, but guard against a
    // truthy non-boolean leaking through from an untyped API response.
    const loose = profile({
      is_super_admin: "yes" as unknown as boolean,
    });
    expect(isSuperAdmin(loose)).toBe(true);
    expect(typeof isSuperAdmin(loose)).toBe("boolean");
  });
});

describe("canSeeAdminSurface", () => {
  const superAdmin = profile({ is_super_admin: true, admin_role: "super_admin" });
  const reviewer = profile({ admin_role: "reviewer" });
  const moderator = profile({ admin_role: "moderator" });
  const billing = profile({ admin_role: "billing" });

  it("gives each tier the queues the backend matrix lets it act on", () => {
    expect(canSeeAdminSurface(reviewer, "/admin/jobs")).toBe(true);
    expect(canSeeAdminSurface(reviewer, "/admin/companies")).toBe(true);
    expect(canSeeAdminSurface(reviewer, "/admin/users")).toBe(false);
    expect(canSeeAdminSurface(reviewer, "/admin/news")).toBe(false);

    expect(canSeeAdminSurface(moderator, "/admin/users")).toBe(true);
    expect(canSeeAdminSurface(moderator, "/admin/events")).toBe(true);
    expect(canSeeAdminSurface(moderator, "/admin/news")).toBe(true);
    expect(canSeeAdminSurface(moderator, "/admin/jobs")).toBe(false);
    expect(canSeeAdminSurface(moderator, "/admin/companies")).toBe(false);

    expect(canSeeAdminSurface(billing, "/admin/support")).toBe(true);
    expect(canSeeAdminSurface(billing, "/admin/reports")).toBe(false);
    expect(canSeeAdminSurface(billing, "/admin/team")).toBe(false);
  });

  it("leaves the dashboard, notifications and settings open to every tier", () => {
    for (const tier of [superAdmin, reviewer, moderator, billing]) {
      expect(canSeeAdminSurface(tier, "/admin")).toBe(true);
      expect(canSeeAdminSurface(tier, "/admin/notifications")).toBe(true);
      expect(canSeeAdminSurface(tier, "/admin/settings")).toBe(true);
    }
  });

  it("keeps traffic telemetry to super admins", () => {
    // It used to be missing from the map, and a missing route is an open one.
    expect(canSeeAdminSurface(superAdmin, "/admin/telemetry")).toBe(true);
    for (const tier of [reviewer, moderator, billing]) {
      expect(canSeeAdminSurface(tier, "/admin/telemetry")).toBe(false);
    }
  });

  it("answers for everything under a surface, not only its own href", () => {
    // The exact-match lookup let any tier open a detail route by URL: the
    // map knew "/admin/users" and had never heard of "/admin/users/42".
    expect(canSeeAdminSurface(reviewer, "/admin/users/42")).toBe(false);
    expect(canSeeAdminSurface(moderator, "/admin/users/42")).toBe(true);
    expect(canSeeAdminSurface(moderator, "/admin/community/7")).toBe(true);
    expect(canSeeAdminSurface(billing, "/admin/community/7")).toBe(false);
    expect(canSeeAdminSurface(moderator, "/admin/team/audit-log")).toBe(false);
    expect(canSeeAdminSurface(superAdmin, "/admin/team/audit-log")).toBe(true);
  });

  it("ignores a query string, so a deep link is judged as its screen", () => {
    expect(canSeeAdminSurface(moderator, "/admin/jobs?job=42")).toBe(false);
    expect(canSeeAdminSurface(reviewer, "/admin/jobs?job=42")).toBe(true);
  });

  it("matches whole path segments, not string prefixes", () => {
    // "/admin/jobsboard" is not under "/admin/jobs". No such route exists
    // today; a prefix match would quietly gate the first one that does.
    expect(canSeeAdminSurface(billing, "/admin/jobsboard")).toBe(true);
  });

  it("refuses a gated surface to anybody who is not an admin", () => {
    expect(canSeeAdminSurface(null, "/admin/jobs")).toBe(false);
    expect(canSeeAdminSurface(undefined, "/admin/jobs")).toBe(false);
    expect(
      canSeeAdminSurface(
        profile({ role: "employer", admin_role: "super_admin" }),
        "/admin/jobs",
      ),
    ).toBe(false);
  });

  it("treats an admin flagged super without a tier as a super admin", () => {
    expect(
      canSeeAdminSurface(profile({ is_super_admin: true }), "/admin/team"),
    ).toBe(true);
  });
});
