import useSWR from "swr";
import type { useTranslations } from "next-intl";
import { adminListAuditLogs, type AdminAuditLog } from "@/lib/api/admin";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AuditLogEntry {
  id: string;
  /** Raw backend event type (e.g. "JOB_APPROVED"). */
  action: string;
  /** name is null when the server names nobody: the platform itself. */
  actor: { id: string; name: string | null };
  target?: { id: string; label: string };
  metadata?: Record<string, string>;
  createdAt: string;
}

// ─── Mapping ─────────────────────────────────────────────────────────────────

function toEntry(log: AdminAuditLog): AuditLogEntry {
  const metadata: Record<string, string> | undefined = log.metadata
    ? Object.fromEntries(
        Object.entries(log.metadata).map(([k, v]) => [k, String(v)]),
      )
    : undefined;

  return {
    id: log._id,
    action: log.eventType,
    actor: {
      id: log.userId ?? "",
      name: log.email ?? log.userId ?? null,
    },
    metadata,
    createdAt: log.timestamp,
  };
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useAdminAuditLog(params?: {
  eventType?: string;
  userId?: string;
  page?: number;
}) {
  // Paged at 50 with the pagination surfaced - the old fixed limit:100
  // showed "the last 100 events, ever" of a collection every login writes
  // to, with no way to go further back.
  const { data, error, isLoading, mutate } = useSWR(
    [
      "admin-audit-logs",
      params?.eventType ?? "",
      params?.userId ?? "",
      params?.page ?? 1,
    ],
    async () => {
      const res = await adminListAuditLogs({
        eventType: params?.eventType,
        userId: params?.userId,
        page: params?.page ?? 1,
        limit: 50,
      });
      // This endpoint returns {total, page, limit} rather than the standard
      // pagination envelope; adapt to the shared pager's shape.
      const totalPages = Math.max(1, Math.ceil(res.total / res.limit));
      return {
        entries: res.logs.map(toEntry),
        pagination: {
          currentPage: res.page,
          totalPages,
          totalItems: res.total,
          hasPrev: res.page > 1,
          hasNext: res.page < totalPages,
        },
      };
    },
  );
  return {
    entries: data?.entries ?? [],
    pagination: data?.pagination,
    isLoading,
    isError: !!error,
    mutate,
  };
}

// ─── Display helpers ─────────────────────────────────────────────────────────

const KNOWN_EVENTS = [
  "LOGIN_SUCCESS",
  "LOGIN_FAILURE",
  "LOGOUT",
  "PASSWORD_CHANGE",
  "PASSWORD_RESET_REQUEST",
  "PASSWORD_RESET_COMPLETE",
  "ACCOUNT_CREATED",
  "ACCOUNT_DEACTIVATED",
  "ACCOUNT_DELETED",
  "ACCOUNT_RESTORED",
  "EMAIL_VERIFICATION",
  "ROLE_CHANGE",
  "RATE_LIMIT_EXCEEDED",
  "USER_SUSPENDED",
  "USER_REINSTATED",
  "ADMIN_INVITED",
  "ADMIN_INVITE_ACCEPTED",
  "ADMIN_ROLE_GRANTED",
  "ADMIN_ROLE_CHANGED",
  "ADMIN_SUSPENDED",
  "ADMIN_REINSTATED",
  "ADMIN_SESSION_REVOKED",
  "STEP_UP_AUTH_SUCCESS",
  "STEP_UP_AUTH_FAILURE",
  "JOB_APPROVED",
  "JOB_REJECTED",
  "JOB_BULK_ACTION",
  "JOB_REPORTED",
  "JOB_RETURNED_TO_QUEUE",
  "COMPANY_APPROVED",
  "COMPANY_REJECTED",
  "COMPANY_SUSPENDED",
  "COMPANY_REINSTATED",
  "COMPANY_VERIFIED",
  "COMPANY_MEMBER_REMOVED_BY_ADMIN",
  "COMPANY_MEMBER_REPORTED",
] as const;

const isKnownEvent = (code: string): code is (typeof KNOWN_EVENTS)[number] =>
  (KNOWN_EVENTS as readonly string[]).includes(code);

/** A readable label for any event type, named or humanized. */
export function actionLabel(
  t: ReturnType<typeof useTranslations<"Admin.people.audit">>,
  eventType: string,
): string {
  if (isKnownEvent(eventType)) return t(`events.${eventType}`);
  const lower = eventType.replace(/_/g, " ").toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

type ActionTone = "rose" | "emerald" | "indigo" | "amber" | "gray";

/** Colour by outcome — destructive red, positive green, neutral gray. */
export function actionTone(eventType: string): ActionTone {
  if (/(REJECT|SUSPEND|FAIL|DELET|DEACTIV|REMOV|RATE_LIMIT|REPORTED)/.test(eventType))
    return "rose";
  if (/(APPROV|REINSTAT|VERIF|RESTOR|SUCCESS|CREATED|ACCEPTED)/.test(eventType))
    return "emerald";
  if (/(INVIT|LOGIN|GRANT)/.test(eventType)) return "indigo";
  if (/(RETURNED_TO_QUEUE|CHANGE|BULK)/.test(eventType)) return "amber";
  return "gray";
}
