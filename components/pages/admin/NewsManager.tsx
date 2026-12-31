"use client";

import { useState } from "react";
import {
  HiOutlineArrowTopRightOnSquare,
  HiOutlineArrowUturnLeft,
  HiOutlineEyeSlash,
  HiOutlineNewspaper,
} from "react-icons/hi2";
import {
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
import { HIDE_NEWS_CONFIRM, RESTORE_NEWS_CONFIRM } from "./confirmCopy";
import { useToaster } from "@/components/ui/Toaster";
import { useAdminNews, type NewsVisibility } from "@/hooks/useAdminNews";
import { useUserProfile } from "@/hooks/useUserProfile";
import { isSuperAdmin } from "@/lib/admin-permissions";
import { adminSetNewsVisibility, triggerNewsScrape } from "@/lib/api/news";
import { formatDate } from "@/lib/date-utils";
import type { AdminNewsItem } from "@/types/news";

const TABS: readonly { value: NewsVisibility; label: string }[] = [
  { value: "all", label: "All" },
  { value: "visible", label: "Visible" },
  { value: "hidden", label: "Hidden" },
];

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
        title: hidden ? "Headline hidden" : "Headline restored",
        description: item.title,
      });
      await mutate();
      setPending(null);
    } catch (caught) {
      showToast({
        type: "error",
        title: hidden
          ? "Couldn't hide the headline"
          : "Couldn't restore the headline",
        description: caught instanceof Error ? caught.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const rowActions = (item: AdminNewsItem): KebabAction[] => [
    {
      label: "Open article",
      icon: HiOutlineArrowTopRightOnSquare,
      // The publisher's own page. The only place the full article exists:
      // nothing here stores it, so there is no internal page to send an
      // admin to, any more than there is for a reader.
      onClick: () => window.open(item.url, "_blank", "noopener,noreferrer"),
    },
    item.hidden
      ? {
          label: "Restore",
          icon: HiOutlineArrowUturnLeft,
          onClick: () => setPending({ hidden: false, item }),
        }
      : {
          label: "Hide",
          icon: HiOutlineEyeSlash,
          danger: true,
          onClick: () => setPending({ hidden: true, item }),
        },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title="News"
        description="Headlines fetched from Government of Canada feeds. Hiding one takes it off the public list."
        actions={
          /*
            Who gets the button, and why it is not everybody on this screen.

            Running the scraper is gated on scraper.manage, which the backend
            grants to super_admin and reviewer. Reading and moderating this
            list is gated on content.moderate, which it grants to super_admin
            and moderator. The two sets overlap in exactly one tier, so a
            moderator would get a 403 from a button sitting on their own
            screen, which is the thing SURFACE_TIERS exists to prevent.

            So the button is offered to super_admins only. A reviewer who can
            run it cannot reach this screen at all, which is a question about
            how the two permissions were split rather than something the
            frontend should paper over: recorded as a gap in the module docs.
          */
          isSuperAdmin(userProfile) ? (
            <ScraperRunButton
              run={triggerNewsScrape}
              idleLabel="Fetch headlines now"
              runningLabel="Fetching…"
              subject="News scrape"
            />
          ) : undefined
        }
      />

      <AdminFilterTabs
        label="Headline visibility"
        tabs={TABS}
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
            <AdminTableTh>Headline</AdminTableTh>
            <AdminTableTh className={PUBLISHER_COLUMN}>Publisher</AdminTableTh>
            <AdminTableTh className={PUBLISHED_COLUMN}>Published</AdminTableTh>
            <AdminTableTh>Status</AdminTableTh>
            <AdminTableTh align="right">Actions</AdminTableTh>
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
                        {item.title}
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
                          <span>{formatDate(item.published_at)}</span>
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
                        {formatDate(item.published_at)}
                      </span>
                    </AdminTableTd>
                    <AdminTableTd>
                      <StatusPill tone={item.hidden ? "rose" : "emerald"}>
                        {item.hidden ? "hidden" : "visible"}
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
          <AdminLoadError what="news" onRetry={() => mutate()} />
        )}
        {!isLoading && !isError && news.length === 0 && (
          <AdminEmptyState
            title={tab === "all" ? "No headlines yet" : `No ${tab} headlines`}
            description={
              tab === "all"
                ? "The feeds are fetched every three hours. Nothing has come through yet."
                : "Nothing in this state. Try another tab."
            }
            icon={HiOutlineNewspaper}
          />
        )}
        <AdminPagination pagination={pagination} onPage={setPage} />
      </AdminTablePanel>

      <ConfirmDialog
        {...HIDE_NEWS_CONFIRM}
        open={pending?.hidden === true}
        subject={pending?.item.title}
        busy={busy}
        onClose={() => (busy ? null : setPending(null))}
        onConfirm={applyVisibility}
      />

      <ConfirmDialog
        {...RESTORE_NEWS_CONFIRM}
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
