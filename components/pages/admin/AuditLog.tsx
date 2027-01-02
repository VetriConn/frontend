"use client";

import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import clsx from "clsx";
import { HiOutlineDocumentText } from "react-icons/hi2";
import {
  useAdminAuditLog,
  actionLabel,
  actionTone,
  type AuditLogEntry,
} from "@/hooks/useAdminAuditLog";
import {
  AdminPageHeader,
  AdminBackLink,
  AdminTablePanel,
  AdminTable,
  AdminTableHead,
  AdminTableTh,
  AdminTableBody,
  AdminTableRow,
  AdminTableTd,
  AdminRowSkeleton,
  AdminEmptyState,
  StatusPill,
  AdminLoadError,
  AdminPagination,
} from "./AdminTablePanel";

const renderMetadata = (meta?: AuditLogEntry["metadata"]) => {
  if (!meta) return null;
  const entries = Object.entries(meta);
  if (entries.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[0.6875rem] text-gray-500">
      {entries.map(([k, v]) => (
        <span key={k}>
          <span className="font-semibold text-gray-600">{k}:</span> {v}
        </span>
      ))}
    </div>
  );
};

// The event families an admin actually hunts for - a full enum dump would
// be noise; "all" plus these covers the review workflows.
const EVENT_FILTERS = [
  "LOGIN_SUCCESS",
  "LOGIN_FAILURE",
  "PASSWORD_CHANGE",
  "JOB_APPROVED",
  "JOB_REJECTED",
  "COMPANY_SUSPENDED",
  "ADMIN_INVITED",
  "RATE_LIMIT_EXCEEDED",
] as const;

const AuditLog = () => {
  const t = useTranslations("Admin.people.audit");
  const format = useFormatter();
  const [eventType, setEventType] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [eventType]);
  const { entries, pagination, isLoading, isError, mutate } = useAdminAuditLog({
    eventType: eventType || undefined,
    page,
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminBackLink href="/admin/team">{t("back")}</AdminBackLink>

      <AdminPageHeader
        title={t("title")}
        description={t("description")}
      />

      <div className="max-w-xs">
        <CustomDropdown
          name="audit-event-type"
          label={t("eventType")}
          hideHeader
          value={eventType}
          onChange={setEventType}
          options={[
            { value: "", label: t("filters.all") },
            ...EVENT_FILTERS.map((value) => ({
              value,
              label: t(`filters.${value}`),
            })),
          ]}
          placeholder={t("filters.all")}
        />
      </div>

      <AdminTablePanel>
        <AdminTable>
          <AdminTableHead>
            <AdminTableTh>{t("columns.action")}</AdminTableTh>
            <AdminTableTh>{t("columns.actor")}</AdminTableTh>
            <AdminTableTh>{t("columns.target")}</AdminTableTh>
            <AdminTableTh>{t("columns.when")}</AdminTableTh>
          </AdminTableHead>
          <AdminTableBody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <AdminRowSkeleton key={i} columns={4} />
                ))
              : entries.map((e) => (
                  <AdminTableRow key={e.id}>
                    <AdminTableTd>
                      <div className="flex flex-col gap-1">
                        <StatusPill tone={actionTone(e.action)}>
                          {actionLabel(t, e.action)}
                        </StatusPill>
                        {renderMetadata(e.metadata)}
                      </div>
                    </AdminTableTd>
                    <AdminTableTd className="font-semibold text-gray-900">
                      {e.actor.name ?? t("system")}
                    </AdminTableTd>
                    <AdminTableTd
                      className={clsx(
                        "text-gray-700",
                        !e.target && "text-gray-400 italic",
                      )}
                    >
                      {e.target?.label ?? "-"}
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-600 tabular-nums">
                      {format.dateTime(new Date(e.createdAt), {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </AdminTableTd>
                  </AdminTableRow>
                ))}
          </AdminTableBody>
        </AdminTable>
        {!isLoading && isError && (
          <AdminLoadError what={t("loadWhat")} onRetry={() => mutate()} />
        )}
        {!isLoading && !isError && entries.length === 0 && (
          <AdminEmptyState
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            icon={HiOutlineDocumentText}
          />
        )}
        <AdminPagination pagination={pagination} onPage={setPage} />
      </AdminTablePanel>
    </div>
  );
};

export default AuditLog;
