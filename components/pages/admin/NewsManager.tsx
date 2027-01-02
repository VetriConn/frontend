"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineArrowTopRightOnSquare,
  HiOutlineArrowUturnLeft,
  HiOutlineEyeSlash,
  HiOutlineNewspaper,
} from "react-icons/hi2";
import {
  AdminClampedTitle,
  AdminEmptyState,
  AdminFilterTabs,
  AdminLoadError,
  AdminPageHeader,
  AdminPagination,
  AdminRowSkeleton,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTablePanel,
  AdminTableRow,
  AdminTableTd,
  AdminTableTh,
  StatusPill,
} from "./AdminTablePanel";
import KebabMenu, { type KebabAction } from "./KebabMenu";
import ConfirmDialog from "./ConfirmDialog";
import ScraperRunButton from "./ScraperRunButton";
import { useConfirmCopy } from "./confirmCopy";
import { useToaster } from "@/components/ui/Toaster";
import { useAdminNews, type NewsVisibility } from "@/hooks/useAdminNews";
import { useUserProfile } from "@/hooks/useUserProfile";
import { canSeeAdminSurface } from "@/lib/admin-permissions";
import { adminSetNewsVisibility, triggerNewsScrape } from "@/lib/api/news";
import { localizedDay } from "@/lib/date-utils";
import type { AdminNewsItem } from "@/types/news";

const TABS: readonly NewsVisibility[] = ["all", "visible", "hidden"];

/*
 * The two columns that fold away as the table narrows, each named once so the
 * header, the data cells and the loading rows cannot disagree about when.
 *
 * Publisher returns at xl, not lg. The console's 256px sidebar docks at lg,
 * so a 1024px viewport leaves the table 704px, which is narrower than the
 * 720px it has at 768 with the sidebar off-canvas. Folding at lg would have
 * brought the fifth column back at exactly the width it does not fit.
 */
const PUBLISHER_COLUMN = "hidden xl:table-cell";
const PUBLISHED_COLUMN = "hidden sm:table-cell";

/** What a confirm dialog is currently asking about. */
type Pending = { hidden: boolean; item: AdminNewsItem } | null;

/**
 * The news moderation screen.
 *
 * One action, both ways: an item is on the public list or it is not. There is
 * no delete and must not be, because the next scraper run would insert a
 * deleted item again while the feed still lists it
 * (../backend/docs/events-and-news/03-decisions.txt D5), so the admin's only
 * lever is `hidden`, which the ingest sets on insert and never overwrites.
 *
 * Nothing here edits an item's words. The title and excerpt are the
 * department's, reproduced under terms that allow a credited excerpt and a
 * link, so rewriting one in our console would be publishing our words under
 * their name. An item that is wrong gets hidden.
 */
const NewsManager = () => {
  const t = useTranslations("Admin.content.news");
  const format = useFormatter();
  const confirms = useConfirmCopy();
  const day = (value?: string) => localizedDay(format.dateTime, value) || "-";
  const [tab, setTab] = useState<NewsVisibility>("all");
  const [page, setPage] = useState(1);
  const { news, pagination, isLoading, isError, mutate } = useAdminNews(
    tab,
    page,
  );
  const { showToast } = useToaster();
  const { userProfile } = useUserProfile();

  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);

  const changeTab = (next: NewsVisibility) => {
    setTab(next);
    // Page 4 of "all" is rarely page 4 of "hidden", and landing past the end
    // shows an empty table that reads as "there are none".
    setPage(1);
  };

  const applyVisibility = async (reason?: string) => {
    if (!pending || !reason) return;
    const { item, hidden } = pending;
    setBusy(true);
    try {
      await adminSetNewsVisibility(item._id, hidden, reason);
      showToast({
        type: "success",
        title: hidden ? t("toasts.hidden") : t("toasts.restored"),
        description: item.title,
      });
      await mutate();
      setPending(null);
    } catch (caught) {
      showToast({
        type: "error",
        title: hidden ? t("toasts.hideFailed") : t("toasts.restoreFailed"),
        description: caught instanceof Error ? caught.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const rowActions = (item: AdminNewsItem): KebabAction[] => [
    {
      label: t("actions.open"),
      icon: HiOutlineArrowTopRightOnSquare,
      // The publisher's own page. The only place the full article exists:
      // nothing here stores it, so there is no internal page to send an
      // admin to, any more than there is for a reader.
      onClick: () => window.open(item.url, "_blank", "noopener,noreferrer"),
    },
    item.hidden
      ? {
          label: t("actions.restore"),
          icon: HiOutlineArrowUturnLeft,
          onClick: () => setPending({ hidden: false, item }),
        }
      : {
          label: t("actions.hide"),
          icon: HiOutlineEyeSlash,
          danger: true,
          onClick: () => setPending({ hidden: true, item }),
        },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("description")}
        actions={
          /*
            Who gets the button: everybody this screen is for.

            Fetching headlines has its own permission, news.fetch, which the
            backend grants to super_admin, moderator and reviewer. Reading
            and moderating this list is content.moderate, held by super_admin
            and moderator, and those two are the tiers SURFACE_TIERS lets
            onto this screen. Both hold news.fetch, so the button is offered
            on the same test as the screen itself and can never be a 403
            sitting on somebody's own page.

            It used to be super_admins only. The fetch was then gated on
            scraper.manage, which a moderator does not hold, so the people
            who moderate the headlines could not ask for fresh ones and had
            to wait for the three-hourly run or for a super admin.

            A reviewer holds news.fetch too and is not offered this screen:
            see the note on "/admin/news" in lib/admin-permissions.ts.
          */
          canSeeAdminSurface(userProfile, "/admin/news") ? (
            <ScraperRunButton
              run={triggerNewsScrape}
              idleLabel={t("fetchNow")}
              runningLabel={t("fetching")}
              subject={t("scrapeSubject")}
            />
          ) : undefined
        }
      />

      <AdminFilterTabs
        label={t("visibilityLabel")}
        tabs={TABS.map((value) => ({ value, label: t(`tabs.${value}`) }))}
        value={tab}
        onChange={changeTab}
      />

      <AdminTablePanel>
        <AdminTable>
          {/*
            Five columns do not fit a narrow table. At 768px the headline was
            left 231px and wrapped to five lines, in rows 145px tall, so a
            screen held five items. Letting the table scroll sideways instead
            would have pushed Status and the actions menu off the edge, which
            is worse: those are what the screen is for.

            So the two secondary columns fold into the line under the
            headline as the width runs out, Publisher below xl and Published
            below sm, and come back as columns when there is room. Nothing is
            dropped at any width, a zoomed desktop included: the feed name
            stays on that line throughout.
          */}
          <AdminTableHead>
            <AdminTableTh>{t("columns.headline")}</AdminTableTh>
            <AdminTableTh className={PUBLISHER_COLUMN}>
              {t("columns.publisher")}
            </AdminTableTh>
            <AdminTableTh className={PUBLISHED_COLUMN}>
              {t("columns.published")}
            </AdminTableTh>
            <AdminTableTh>{t("columns.status")}</AdminTableTh>
            <AdminTableTh align="right">{t("columns.actions")}</AdminTableTh>
          </AdminTableHead>
          <AdminTableBody>
            {isLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <AdminRowSkeleton
                    key={index}
                    columns={5}
                    cellClassNames={[
                      undefined,
                      PUBLISHER_COLUMN,
                      PUBLISHED_COLUMN,
                    ]}
                  />
                ))
              : news.map((item) => (
                  <AdminTableRow key={item._id}>
                    <AdminTableTd className="font-semibold text-gray-900 max-w-md">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-primary transition-colors"
                      >
                        {/* A scraped headline has no length limit, and real
                            ones already pass 220 characters. */}
                        <AdminClampedTitle>{item.title}</AdminClampedTitle>
                      </a>
                      {/* gray-500, not 400: at 12px the lighter grey is
                          2.5:1 on white, and this line now carries the
                          publisher on a narrow screen. */}
                      <span className="block text-xs font-normal text-gray-500">
                        <span className="xl:hidden">
                          <span>{item.publisher}</span>
                          {" · "}
                        </span>
                        <span className="sm:hidden">
                          <span>{day(item.published_at)}</span>
                          {" · "}
                        </span>
                        <span>{item.source_name}</span>
                      </span>
                    </AdminTableTd>
                    <AdminTableTd className={PUBLISHER_COLUMN}>
                      {item.publisher}
                    </AdminTableTd>
                    <AdminTableTd className={PUBLISHED_COLUMN}>
                      <span className="whitespace-nowrap">
                        {day(item.published_at)}
                      </span>
                    </AdminTableTd>
                    <AdminTableTd>
                      <StatusPill tone={item.hidden ? "rose" : "emerald"}>
                        {item.hidden ? t("pill.hidden") : t("pill.visible")}
                      </StatusPill>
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
        {!isLoading && !isError && news.length === 0 && (
          <AdminEmptyState
            title={
              tab === "all" ? t("emptyAllTitle") : t(`emptyTitle.${tab}`)
            }
            description={tab === "all" ? t("emptyAllBody") : t("emptyBody")}
            icon={HiOutlineNewspaper}
          />
        )}
        <AdminPagination pagination={pagination} onPage={setPage} />
      </AdminTablePanel>

      <ConfirmDialog
        {...confirms.hideNews}
        open={pending?.hidden === true}
        subject={pending?.item.title}
        busy={busy}
        onClose={() => (busy ? null : setPending(null))}
        onConfirm={applyVisibility}
      />

      <ConfirmDialog
        {...confirms.restoreNews}
        open={pending?.hidden === false}
        subject={pending?.item.title}
        busy={busy}
        onClose={() => (busy ? null : setPending(null))}
        onConfirm={applyVisibility}
      />
    </div>
  );
};

export default NewsManager;
