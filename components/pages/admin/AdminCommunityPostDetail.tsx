"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineUser,
  HiOutlineCalendar,
  HiOutlineHashtag,
  HiOutlineTrash,
} from "react-icons/hi2";
import {
  useAdminCommunity,
  removeAdminCommunityPost,
  type AdminCommunityPost,
} from "@/hooks/useAdminCommunity";
import {
  AdminPageHeader,
  AdminBackLink,
  AdminNotFound,
  AdminDetailField,
} from "./AdminTablePanel";
import ConfirmDialog from "./ConfirmDialog";
import { useConfirmCopy } from "./confirmCopy";
import { useToaster } from "@/components/ui/Toaster";
import { localizedDay } from "@/lib/date-utils";
import { ADMIN_PANEL_SURFACE } from "@/components/ui/panelStyles";

interface Props {
  postId: string;
}

const AdminCommunityPostDetail = ({ postId }: Props) => {
  const t = useTranslations("Admin.moderation.post");
  const tCommunity = useTranslations("Admin.moderation.community");
  const confirm = useConfirmCopy();
  const format = useFormatter();
  const { posts, isLoading, mutate } = useAdminCommunity();
  const { showToast } = useToaster();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const post = useMemo<AdminCommunityPost | null>(
    () => posts.find((p) => p.id === postId) ?? null,
    [posts, postId],
  );

  const handleRemove = async (reason?: string) => {
    if (!post || !reason) return;
    setBusy(true);
    try {
      await removeAdminCommunityPost(post.id, reason);
      showToast({ type: "success", title: tCommunity("removed") });
      await mutate(posts.filter((p) => p.id !== post.id), false);
    } catch {
      showToast({ type: "error", title: tCommunity("removeFailed") });
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="h-5 w-32 bg-gray-100 rounded animate-shimmer" />
        <div className="h-8 w-2/3 bg-gray-100 rounded animate-shimmer" />
        <div className={`${ADMIN_PANEL_SURFACE} p-6 space-y-3`}>
          <div className="h-4 w-1/3 bg-gray-100 rounded animate-shimmer" />
          <div className="h-3 w-2/3 bg-gray-100 rounded animate-shimmer" />
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <AdminNotFound
        title={t("notFoundTitle")}
        description={t("notFoundBody")}
        backHref="/admin/community"
        backLabel={t("back")}
      />
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <AdminBackLink href="/admin/community">{t("back")}</AdminBackLink>

      <AdminPageHeader
        title={post.title}
        description={t("description")}
        actions={
          <button
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
          >
            <HiOutlineTrash className="w-4 h-4" />
            {t("removePost")}
          </button>
        }
      />

      <section className={`${ADMIN_PANEL_SURFACE} shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 md:p-6`}>
        <h2 className="text-base font-semibold text-gray-900">{t("details")}</h2>
        <p className="text-xs text-gray-500 mt-0.5 mb-5">
          {t("detailsNote")}
        </p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
          <AdminDetailField
            icon={HiOutlineUser}
            label={t("author")}
            value={post.author}
          />
          <AdminDetailField
            icon={HiOutlineCalendar}
            label={t("posted")}
            value={localizedDay(format.dateTime, post.postedAt) || "-"}
          />
          <AdminDetailField
            icon={HiOutlineHashtag}
            label={t("id")}
            value={post.id}
          />
        </dl>
      </section>

      <ConfirmDialog
        {...confirm.removePost}
        open={confirmOpen}
        subject={post.title}
        busy={busy}
        onClose={() => (busy ? null : setConfirmOpen(false))}
        onConfirm={handleRemove}
      />
    </div>
  );
};

export default AdminCommunityPostDetail;
