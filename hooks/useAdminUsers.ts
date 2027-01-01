import useSWR from "swr";
import {
  adminListMembers,
  adminGetMember,
  type AdminMember,
  adminMemberCounts,
} from "@/lib/api/admin";

export type AdminUserStatus = "active" | "suspended";

export interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  registeredAt: string;
  applications: number;
  status: AdminUserStatus;
}

function toAdminUser(m: AdminMember): AdminUser {
  return {
    id: m._id,
    full_name: m.full_name,
    email: m.email,
    registeredAt: m.createdAt ?? "",
    applications: m.application_count ?? 0,
    status: m.status === "suspended" ? "suspended" : "active",
  };
}

const ADMIN_USERS_PAGE_SIZE = 20;

export function useAdminUsers(page = 1) {
  // Server pagination: the backend already skips/limits, and the old
  // limit:100 fetch both rendered a 100-row DOM and silently capped the list.
  const { data, error, isLoading, mutate } = useSWR(
    ["admin-members", page],
    async () => {
      const res = await adminListMembers({
        page,
        limit: ADMIN_USERS_PAGE_SIZE,
      });
      return {
        users: res.members.map(toAdminUser),
        total: res.total,
        totalPages: Math.max(1, Math.ceil(res.total / ADMIN_USERS_PAGE_SIZE)),
      };
    },
    // Page flips keep the previous rows on screen instead of collapsing the
    // table to a skeleton (matches useJobs/useUserProfile).
    { keepPreviousData: true },
  );
  return {
    users: data?.users ?? [],
    total: data?.total ?? 0,
    totalPages: data?.totalPages ?? 1,
    isLoading,
    isError: !!error,
    mutate,
  };
}

/**
 * The full member record, for the detail view. It used to scan the list fetch
 * for the id - which only ever held the first page, so any member beyond it
 * rendered as "not found".
 */
export function useAdminMemberDetail(userId: string | undefined) {
  const { data, error, isLoading, mutate } = useSWR(
    userId ? ["admin-member-detail", userId] : null,
    async () => (userId ? await adminGetMember(userId) : null),
  );
  return { member: data ?? null, isLoading, error, mutate };
}

// Suspending and reinstating a member are not here. Both are step-up
// protected, so they need the acting admin's credentials, and the one place
// that sends them and refreshes the list afterwards is
// components/pages/admin/memberStanding.ts.

/** Member counts for the users page's summary cards. */
export function useAdminMemberCounts() {
  const { data: counts, mutate } = useSWR(
    "admin-member-counts",
    adminMemberCounts,
  );
  return { counts, mutate };
}
