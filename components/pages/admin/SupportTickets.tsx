"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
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
  TICKET_TYPE_LABEL,
  TICKET_STATUS_LABEL,
  TICKET_PRIORITY_LABEL,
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
import { formatDate } from "@/lib/date-utils";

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

const FILTER_OPTIONS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All Tickets" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "critical_unresolved", label: "Critical (unresolved)" },
];


// ─── Page ────────────────────────────────────────────────────────────────────

const SupportTickets = () => {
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
      name: userProfile?.full_name ?? "Admin",
    }),
    [userProfile],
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
      open: count(tickets.filter((t) => t.status === "open").length),
      criticalUnresolved: count(
        tickets.filter(
          (t) =>
            t.priority === "critical" &&
            t.status !== "resolved" &&
            t.status !== "closed",
        ).length,
      ),
    };
  }, [tickets, known]);

  const visible = useMemo(() => {
    let list = tickets;
    if (scope === "mine") {
      list = list.filter((t) => t.assignedTo?.id === currentAdmin.id);
    } else if (scope === "unassigned") {
      list = list.filter((t) => !t.assignedTo);
    }
    if (filter === "all") return list;
    if (filter === "critical_unresolved") {
      return list.filter(
        (t) =>
          t.priority === "critical" &&
          t.status !== "resolved" &&
          t.status !== "closed",
      );
    }
    return list.filter((t) => t.status === filter);
  }, [tickets, filter, scope, currentAdmin.id]);

  const openTicket = useMemo(
    () => tickets.find((t) => t.id === openTicketId) ?? null,
    [tickets, openTicketId],
  );

  const handleTicketChange = async (next: AdminTicket) => {
    await mutate(
      {
        tickets: tickets.map((t) => (t.id === next.id ? next : t)),
        pagination,
      },
      false,
    );
  };

  const handleClaim = async (t: AdminTicket) => {
    if (!currentAdmin.id) {
      showToast({ type: "error", title: "You need to be signed in." });
      return;
    }
    if (t.assignedTo?.id === currentAdmin.id) return;
    try {
      await claimAdminTicket(t.id, currentAdmin);
      const updated: AdminTicket = { ...t, assignedTo: currentAdmin };
      await handleTicketChange(updated);
      showToast({
        type: "success",
        title: "Ticket claimed",
        description: t.subject,
      });
    } catch {
      showToast({ type: "error", title: "Couldn't claim ticket" });
    }
  };

  const handleResolve = async (t: AdminTicket) => {
    try {
      await resolveAdminTicket(t.id);
      await handleTicketChange({ ...t, status: "resolved" });
      showToast({ type: "success", title: "Ticket resolved", description: t.subject });
    } catch {
      showToast({ type: "error", title: "Couldn't resolve ticket" });
    }
  };

  const rowActions = (t: AdminTicket): KebabAction[] => {
    const actions: KebabAction[] = [
      {
        label: "View ticket",
        icon: HiOutlineEye,
        onClick: () => setOpenTicketId(t.id),
      },
    ];
    if (!t.assignedTo) {
      actions.push({
        label: "Claim",
        icon: HiOutlineHandRaised,
        onClick: () => handleClaim(t),
      });
    }
    if (t.status !== "resolved" && t.status !== "closed") {
      actions.push({
        label: "Mark resolved",
        icon: HiOutlineCheckCircle,
        onClick: () => handleResolve(t),
      });
    }
    return actions;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title="Support Tickets"
        description="Manage and respond to user support requests."
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-5">
        <AdminStatCard label="Total Tickets" value={stats.total} tone="indigo" />
        <AdminStatCard label="Open Tickets" value={stats.open} tone="amber" />
        <AdminStatCard
          label="Critical Unresolved"
          value={stats.criticalUnresolved}
          tone="rose"
        />
      </div>

      {/* Scope + filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Ticket scope"
          className="inline-flex items-center rounded-xl border border-gray-200 bg-white p-1"
        >
          {(
            [
              { value: "mine", label: "Mine" },
              { value: "unassigned", label: "Unassigned" },
              { value: "all", label: "All" },
            ] as const
          ).map((opt) => {
            const active = scope === opt.value;
            return (
              <button
                key={opt.value}
                role="tab"
                aria-selected={active}
                onClick={() => setScope(opt.value)}
                className={clsx(
                  "px-3.5 py-1.5 rounded-lg text-xs md:text-sm font-semibold transition-colors",
                  active
                    ? "bg-primary text-white shadow-[0_8px_20px_-12px_rgba(229,62,62,0.7)]"
                    : "text-gray-600 hover:text-gray-900",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <label
            htmlFor="ticket-filter"
            className="text-sm font-semibold text-gray-700"
          >
            Filter:
          </label>
          <div className="relative">
            <select
              id="ticket-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value as FilterValue)}
              className="appearance-none pl-3.5 pr-9 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition cursor-pointer"
            >
              {FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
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
            <AdminTableTh>Ticket ID</AdminTableTh>
            <AdminTableTh>Subject</AdminTableTh>
            <AdminTableTh>Submitted By</AdminTableTh>
            <AdminTableTh>Type</AdminTableTh>
            <AdminTableTh>Priority</AdminTableTh>
            <AdminTableTh>Status</AdminTableTh>
            <AdminTableTh>Assignee</AdminTableTh>
            <AdminTableTh>Date</AdminTableTh>
            <AdminTableTh align="right">Actions</AdminTableTh>
          </AdminTableHead>
          <AdminTableBody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <AdminRowSkeleton key={i} columns={9} />
                ))
              : visible.map((t) => (
                  <AdminTableRow key={t.id} onOpen={() => setOpenTicketId(t.id)}>
                    <AdminTableTd className="font-semibold text-gray-700 tabular-nums">
                      {t.reference}
                    </AdminTableTd>
                    <AdminTableTd className="font-semibold text-gray-900 max-w-xs">
                      <span className="block truncate" title={t.subject}>
                        {t.subject}
                      </span>
                    </AdminTableTd>
                    <AdminTableTd>{t.submitter.name}</AdminTableTd>
                    <AdminTableTd className="text-gray-600">
                      {TICKET_TYPE_LABEL[t.type]}
                    </AdminTableTd>
                    <AdminTableTd>
                      <span
                        className={clsx(
                          "inline-flex items-center px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold ring-1",
                          PRIORITY_TONE[t.priority],
                        )}
                      >
                        {TICKET_PRIORITY_LABEL[t.priority]}
                      </span>
                    </AdminTableTd>
                    <AdminTableTd>
                      <span
                        className={clsx(
                          "inline-flex items-center px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold ring-1",
                          STATUS_TONE[t.status],
                        )}
                      >
                        {TICKET_STATUS_LABEL[t.status]}
                      </span>
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-700">
                      {t.assignedTo ? (
                        <span
                          className={clsx(
                            "inline-flex items-center px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold ring-1",
                            t.assignedTo.id === currentAdmin.id
                              ? "bg-primary/10 text-primary ring-primary/20"
                              : "bg-gray-100 text-gray-700 ring-gray-200/70",
                          )}
                        >
                          {t.assignedTo.id === currentAdmin.id
                            ? "You"
                            : t.assignedTo.name}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400 italic">
                          Unassigned
                        </span>
                      )}
                    </AdminTableTd>
                    <AdminTableTd className="tabular-nums text-gray-600">
                      {formatDate(t.createdAt)}
                    </AdminTableTd>
                    <AdminTableTd align="right">
                      <KebabMenu actions={rowActions(t)} />
                    </AdminTableTd>
                  </AdminTableRow>
                ))}
          </AdminTableBody>
        </AdminTable>
        {!isLoading && isError && (
          <AdminLoadError what="support tickets" onRetry={() => mutate()} />
        )}
        {!isLoading && !isError && visible.length === 0 && (
          <AdminEmptyState
            title={
              filter === "all"
                ? "No support tickets yet"
                : "No tickets match this filter"
            }
            description={
              filter === "all"
                ? "User-submitted tickets will appear here."
                : "Try a different filter to see other tickets."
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
