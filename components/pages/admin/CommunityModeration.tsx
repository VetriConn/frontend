"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineChatBubbleLeftRight,
  HiOutlineEye,
  HiOutlineFlag,
  HiOutlineTrash,
  HiOutlineArrowUturnLeft,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import {
  useAdminContentCounts,
  useAdminCommunity,
  removeAdminCommunityPost,
  flagAdminCommunityPost,
  restoreAdminCommunityPost,
  type AdminCommunityPost,
} from "@/hooks/useAdminCommunity";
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
  StatusPill,
  AdminStatCard,
  AdminStatRow,
  AdminLoadError,
} from "./AdminTablePanel";
import KebabMenu, { type KebabAction } from "./KebabMenu";
import DetailDrawer from "./DetailDrawer";
import ConfirmDialog from "./ConfirmDialog";
import { useConfirmCopy } from "./confirmCopy";
import { useToaster } from "@/components/ui/Toaster";
import { localizedDay } from "@/lib/date-utils";

const CommunityModeration = () => {
  const t = useTranslations("Admin.moderation.community");
  const confirm = useConfirmCopy();
  const format = useFormatter();
  const day = (value: string) => localizedDay(format.dateTime, value) || "-";
  const { posts, isLoading, isError, mutate } = useAdminCommunity();
  const { counts, mutate: mutateCounts } = useAdminContentCounts();
  const [viewing, setViewing] = useState<AdminCommunityPost | null>(null);
  const { showToast } = useToaster();
  const [target, setTarget] = useState<AdminCommunityPost | null>(null);
  const [busy, setBusy] = useState(false);

  const handleRemove = async (reason?: string) => {
    if (!target || !reason) return;
    setBusy(true);
    try {
      await removeAdminCommunityPost(target.id, reason);
      showToast({
        type: "success",
        title: t("removed"),
        description: t("removedBody", { title: target.title }),
      });
      await mutate(posts.filter((p) => p.id !== target.id), false);
      mutateCounts();
      setTarget(null);
    } catch {
      showToast({ type: "error", title: t("removeFailed") });
    } finally {
      setBusy(false);
    }
  };

  const moderate = async (
    p: AdminCommunityPost,
    action: "flag" | "restore",
  ) => {
    try {
      if (action === "flag") await flagAdminCommunityPost(p.id, "Flagged for review");
      else await restoreAdminCommunityPost(p.id);
      showToast({
        type: "success",
        title: action === "flag" ? t("flaggedToast") : t("restored"),
      });
      await mutate();
      mutateCounts();
    } catch {
      showToast({ type: "error", title: t("updateFailed") });
    }
  };

  const rowActions = (p: AdminCommunityPost): KebabAction[] => {
    const actions: KebabAction[] = [
      { label: t("viewPost"), icon: HiOutlineEye, onClick: () => setViewing(p) },
    ];
    if (p.moderation_status !== "flagged" && p.moderation_status !== "removed") {
      actions.push({
        label: t("flag"),
        icon: HiOutlineFlag,
        onClick: () => moderate(p, "flag"),
      });
    }
    if (p.moderation_status !== "visible") {
      actions.push({
        label: t("restore"),
        icon: HiOutlineArrowUturnLeft,
        onClick: () => moderate(p, "restore"),
      });
    }
    if (p.moderation_status !== "removed") {
      actions.push({
        label: t("remove"),
        icon: HiOutlineTrash,
        danger: true,
        onClick: () => setTarget(p),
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

      <AdminStatRow>
        <AdminStatCard
          icon={HiOutlineChatBubbleLeftRight}
          label={t("total")}
          value={counts?.total ?? "-"}
          tone="indigo"
        />
        <AdminStatCard
          icon={HiOutlineCheckCircle}
          label={t("visible")}
          value={counts?.visible ?? "-"}
          tone="emerald"
        />
        <AdminStatCard
          icon={HiOutlineFlag}
          label={t("flagged")}
          value={counts?.flagged ?? "-"}
          tone="amber"
        />
        <AdminStatCard
          icon={HiOutlineTrash}
          label={t("removedStat")}
          value={counts?.removed ?? "-"}
          tone="rose"
        />
      </AdminStatRow>

      <AdminTablePanel>
        <AdminTable>
          <AdminTableHead>
            <AdminTableTh>{t("columns.title")}</AdminTableTh>
            <AdminTableTh>{t("columns.author")}</AdminTableTh>
            <AdminTableTh>{t("columns.date")}</AdminTableTh>
            <AdminTableTh>{t("columns.status")}</AdminTableTh>
            <AdminTableTh align="right">
              {t("columns.actions")}
            </AdminTableTh>
          </AdminTableHead>
          <AdminTableBody>
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <AdminRowSkeleton key={i} columns={5} />
                ))
              : posts.map((p) => (
                  <AdminTableRow key={p.id} onOpen={() => setViewing(p)}>
                    <AdminTableTd className="font-semibold text-gray-900">
                      {p.title}
                    </AdminTableTd>
                    <AdminTableTd>{p.author}</AdminTableTd>
                    <AdminTableTd>{day(p.postedAt)}</AdminTableTd>
                    <AdminTableTd>
                      <StatusPill
                        tone={
                          p.moderation_status === "removed"
                            ? "rose"
                            : p.moderation_status === "flagged"
                              ? "amber"
                              : "emerald"
                        }
                      >
                        {t(`status.${p.moderation_status}`)}
                      </StatusPill>
                    </AdminTableTd>
                    <AdminTableTd align="right">
                      <KebabMenu actions={rowActions(p)} />
                    </AdminTableTd>
                  </AdminTableRow>
                ))}
          </AdminTableBody>
        </AdminTable>
        {!isLoading && isError && (
          <AdminLoadError what={t("what")} onRetry={() => mutate()} />
        )}
        {!isLoading && !isError && posts.length === 0 && (
          <AdminEmptyState
            title={t("emptyTitle")}
            description={t("emptyBody")}
            icon={HiOutlineChatBubbleLeftRight}
          />
        )}
      </AdminTablePanel>

      <DetailDrawer
        open={!!viewing}
        title={t("drawerTitle")}
        onClose={() => setViewing(null)}
      >
        {viewing && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                {viewing.title}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {viewing.author} · {day(viewing.postedAt)}
              </p>
            </div>
            <StatusPill
              tone={
                viewing.moderation_status === "removed"
                  ? "rose"
                  : viewing.moderation_status === "flagged"
                    ? "amber"
                    : "emerald"
              }
            >
              {t(`status.${viewing.moderation_status}`)}
            </StatusPill>
            <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
              {viewing.body}
            </p>
          </div>
        )}
      </DetailDrawer>

      <ConfirmDialog
        {...confirm.removePost}
        open={!!target}
        subject={target?.title}
        busy={busy}
        onClose={() => (busy ? null : setTarget(null))}
        onConfirm={handleRemove}
      />
    </div>
  );
};

export default CommunityModeration;
