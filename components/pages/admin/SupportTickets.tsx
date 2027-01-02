"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineLifebuoy,
  HiOutlineExclamationTriangle,
  HiOutlineEnvelope,
  HiOutlineEye,
  HiOutlineHandRaised,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import {
  useAdminSupportTickets,
  claimAdminTicket,
  resolveAdminTicket,
  type AdminTicket,
  type TicketStatus,
  type TicketPriority,
  type TicketScope,
} from "@/hooks/useAdminSupport";
import {
  AdminPageHeader,
  AdminTablePanel,
  AdminTable,
  AdminTableHead,
  AdminTableTh,
  AdminTableBody,
  AdminTableRow,
  AdminTableTd,
  AdminRowSkeleton,
  AdminEmptyState,
  AdminStatCard,
  AdminPagination,
  AdminLoadError,
} from "./AdminTablePanel";
import KebabMenu, { type KebabAction } from "./KebabMenu";
import TicketDetailDialog from "./TicketDetailDialog";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useToaster } from "@/components/ui/Toaster";
import { localizedDay } from "@/lib/date-utils";

// ─── Pill styles ─────────────────────────────────────────────────────────────

const STATUS_TONE: Record<TicketStatus, string> = {
  open: "bg-amber-50 text-amber-700 ring-amber-200/70",
  in_progress: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  closed: "bg-gray-100 text-gray-600 ring-gray-200/70",
};

const PRIORITY_TONE: Record<TicketPriority, string> = {
  low: "bg-gray-100 text-gray-700 ring-gray-200/70",
  medium: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  high: "bg-rose-50 text-rose-700 ring-rose-200/70",
  critical: "bg-rose-600 text-white ring-rose-700/30",
};

// ─── Filter type ─────────────────────────────────────────────────────────────

type FilterValue = "all" | TicketStatus | "critical_unresolved";

const FILTER_OPTIONS: readonly FilterValue[] = [
  "all",
  "open",
  "in_progress",
  "resolved",
  "closed",
  "critical_unresolved",
];

const SCOPES: readonly TicketScope[] = ["mine", "unassigned", "all"];

// ─── Page ────────────────────────────────────────────────────────────────────

const SupportTickets = () => {
  const t = useTranslations("Admin.content.support");
  const tTicket = useTranslations("Admin.people.ticket");
  const format = useFormatter();
  const filterLabel = (value: FilterValue) => {
    if (value === "all") return t("filters.all");
    if (value === "critical_unresolved") return t("filters.criticalUnresolved");
    return tTicket(`status.${value}`);
  };
  const [page, setPage] = useState(1);
  const { tickets, pagination, isLoading, isError, mutate } = useAdminSupportTickets(page);
  const { userProfile } = useUserProfile();
  const { showToast } = useToaster();
  const [filter, setFilter] = useState<FilterValue>("all");
  const [scope, setScope] = useState<TicketScope>("all");
  // A filter change starts back at page 1 - page 3 of a different filter
  // is meaningless.
  useEffect(() => setPage(1), [filter, scope]);
  const [openTicketId, setOpenTicketId] = useState<string | null>(null);

  const currentAdmin = useMemo(
    () => ({
      id: (userProfile as { id?: string } | null)?.id ?? "",
      name: userProfile?.full_name ?? t("adminFallbackName"),
    }),
    [userProfile, t],
  );

  /*
    Counted from the tickets, so they are only numbers once the tickets have
    arrived. While they load, and when the request fails, the hook hands back
    an empty list, and counting that gave "Total Tickets 0, Open Tickets 0,
    Critical Unresolved 0": three facts about a queue nobody had been shown.
    Unknown is a dash here, as on every other console screen.
  */
  const known = !isLoading && !isError;
  const stats = useMemo(() => {
    const count = (value: number) => (known ? value : "-");
    return {
      total: count(tickets.length),
      open: count(tickets.filter((item) => item.status === "open").length),
      criticalUnresolved: count(
        tickets.filter(
          (item) =>
            item.priority === "critical" &&
            item.status !== "resolved" &&
            item.status !== "closed",
        ).length,
      ),
    };
  }, [tickets, known]);

  const visible = useMemo(() => {
    let list = tickets;
    if (scope === "mine") {
      list = list.filter((item) => item.assignedTo?.id === currentAdmin.id);
    } else if (scope === "unassigned") {
      list = list.filter((item) => !item.assignedTo);
    }
    if (filter === "all") return list;
    if (filter === "critical_unresolved") {
      return list.filter(
        (item) =>
          item.priority === "critical" &&
          item.status !== "resolved" &&
          item.status !== "closed",
      );
    }
    return list.filter((item) => item.status === filter);
  }, [tickets, filter, scope, currentAdmin.id]);

  const openTicket = useMemo(
    () => tickets.find((item) => item.id === openTicketId) ?? null,
    [tickets, openTicketId],
  );

  const handleTicketChange = async (next: AdminTicket) => {
    await mutate(
      {
        tickets: tickets.map((item) => (item.id === next.id ? next : item)),
        pagination,
      },
      false,
    );
  };

  const handleClaim = async (item: AdminTicket) => {
    if (!currentAdmin.id) {
      showToast({ type: "error", title: t("toasts.signInNeeded") });
      return;
    }
    if (item.assignedTo?.id === currentAdmin.id) return;
    try {
      await claimAdminTicket(item.id, currentAdmin);
      const updated: AdminTicket = { ...item, assignedTo: currentAdmin };
      await handleTicketChange(updated);
      showToast({
        type: "success",
        title: t("toasts.claimed"),
        description: item.subject,
      });
    } catch {
      showToast({ type: "error", title: t("toasts.claimFailed") });
    }
  };

  const handleResolve = async (item: AdminTicket) => {
    try {
      await resolveAdminTicket(item.id);
      await handleTicketChange({ ...item, status: "resolved" });
      showToast({ type: "success", title: t("toasts.resolved"), description: item.subject });
    } catch {
      showToast({ type: "error", title: t("toasts.resolveFailed") });
    }
  };

  const rowActions = (item: AdminTicket): KebabAction[] => {
    const actions: KebabAction[] = [
      {
        label: t("actions.view"),
        icon: HiOutlineEye,
        onClick: () => setOpenTicketId(item.id),
      },
    ];
    if (!item.assignedTo) {
      actions.push({
        label: t("actions.claim"),
        icon: HiOutlineHandRaised,
        onClick: () => handleClaim(item),
      });
    }
    if (item.status !== "resolved" && item.status !== "closed") {
      actions.push({
        label: t("actions.resolve"),
        icon: HiOutlineCheckCircle,
        onClick: () => handleResolve(item),
      });
    }
    return actions;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("description")}
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-5">
        <AdminStatCard label={t("totalTickets")} value={stats.total} tone="indigo" />
        <AdminStatCard label={t("openTickets")} value={stats.open} tone="amber" />
        <AdminStatCard
          label={t("criticalUnresolved")}
          value={stats.criticalUnresolved}
          tone="rose"
        />
      </div>

      {/* Scope + filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label={t("scopeLabel")}
          className="inline-flex items-center rounded-xl border border-gray-200 bg-white p-1"
        >
          {SCOPES.map((value) => {
            const active = scope === value;
            return (
              <button
                key={value}
                role="tab"
                aria-selected={active}
                onClick={() => setScope(value)}
                className={clsx(
                  "px-3.5 py-1.5 rounded-lg text-xs md:text-sm font-semibold transition-colors",
                  active
                    ? "bg-primary text-white shadow-[0_8px_20px_-12px_rgba(229,62,62,0.7)]"
                    : "text-gray-600 hover:text-gray-900",
                )}
              >
                {t(`scope.${value}`)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <label
            htmlFor="ticket-filter"
            className="text-sm font-semibold text-gray-700"
          >
            {t("filterLabel")}
          </label>
          <div className="relative">
            <select
              id="ticket-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value as FilterValue)}
              className="appearance-none pl-3.5 pr-9 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition cursor-pointer"
            >
              {FILTER_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {filterLabel(value)}
                </option>
              ))}
            </select>
            <span
              aria-hidden
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
            >
              ▾
            </span>
          </div>
        </div>
      </div>

      {/* Table */}
      <AdminTablePanel>
        <AdminTable>
          <AdminTableHead>
            <AdminTableTh>{t("columns.ticketId")}</AdminTableTh>
            <AdminTableTh>{t("columns.subject")}</AdminTableTh>
            <AdminTableTh>{t("columns.submittedBy")}</AdminTableTh>
            <AdminTableTh>{t("columns.type")}</AdminTableTh>
            <AdminTableTh>{t("columns.priority")}</AdminTableTh>
            <AdminTableTh>{t("columns.status")}</AdminTableTh>
            <AdminTableTh>{t("columns.assignee")}</AdminTableTh>
            <AdminTableTh>{t("columns.date")}</AdminTableTh>
            <AdminTableTh align="right">{t("columns.actions")}</AdminTableTh>
          </AdminTableHead>
          <AdminTableBody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <AdminRowSkeleton key={i} columns={9} />
                ))
              : visible.map((item) => (
                  <AdminTableRow key={item.id} onOpen={() => setOpenTicketId(item.id)}>
                    <AdminTableTd className="font-semibold text-gray-700 tabular-nums">
                      {item.reference}
                    </AdminTableTd>
                    <AdminTableTd className="font-semibold text-gray-900 max-w-xs">
                      <span className="block truncate" title={item.subject}>
                        {item.subject}
                      </span>
                    </AdminTableTd>
                    <AdminTableTd>{item.submitter.name}</AdminTableTd>
                    <AdminTableTd className="text-gray-600">
                      {tTicket(`type.${item.type}`)}
                    </AdminTableTd>
                    <AdminTableTd>
                      <span
                        className={clsx(
                          "inline-flex items-center px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold ring-1",
                          PRIORITY_TONE[item.priority],
                        )}
                      >
                        {tTicket(`priority.${item.priority}`)}
                      </span>
                    </AdminTableTd>
                    <AdminTableTd>
                      <span
                        className={clsx(
                          "inline-flex items-center px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold ring-1",
                          STATUS_TONE[item.status],
                        )}
                      >
                        {tTicket(`status.${item.status}`)}
                      </span>
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-700">
                      {item.assignedTo ? (
                        <span
                          className={clsx(
                            "inline-flex items-center px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold ring-1",
                            item.assignedTo.id === currentAdmin.id
                              ? "bg-primary/10 text-primary ring-primary/20"
                              : "bg-gray-100 text-gray-700 ring-gray-200/70",
                          )}
                        >
                          {item.assignedTo.id === currentAdmin.id
                            ? t("you")
                            : item.assignedTo.name}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400 italic">
                          {t("unassigned")}
                        </span>
                      )}
                    </AdminTableTd>
                    <AdminTableTd className="tabular-nums text-gray-600">
                      {localizedDay(format.dateTime, item.createdAt) || "-"}
                    </AdminTableTd>
                    <AdminTableTd align="right">
                      <KebabMenu actions={rowActions(item)} />
                    </AdminTableTd>
                  </AdminTableRow>
                ))}
          </AdminTableBody>
        </AdminTable>
        {!isLoading && isError && (
          <AdminLoadError what={t("loadErrorWhat")} onRetry={() => mutate()} />
        )}
        {!isLoading && !isError && visible.length === 0 && (
          <AdminEmptyState
            title={
              filter === "all" ? t("emptyAllTitle") : t("emptyFilteredTitle")
            }
            description={
              filter === "all" ? t("emptyAllBody") : t("emptyFilteredBody")
            }
            icon={
              filter === "critical_unresolved"
                ? HiOutlineExclamationTriangle
                : filter === "all"
                  ? HiOutlineLifebuoy
                  : HiOutlineEnvelope
            }
          />
        )}
        <AdminPagination pagination={pagination} onPage={setPage} />
      </AdminTablePanel>

      <TicketDetailDialog
        ticket={openTicket}
        onClose={() => setOpenTicketId(null)}
        onTicketChange={handleTicketChange}
      />
    </div>
  );
};

export default SupportTickets;
