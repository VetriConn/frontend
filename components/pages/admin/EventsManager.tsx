"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  HiOutlineArrowTopRightOnSquare,
  HiOutlineArrowUturnLeft,
  HiOutlineCalendarDays,
  HiOutlinePencilSquare,
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineXCircle,
} from "react-icons/hi2";
import {
  AdminClampedTitle,
  AdminEmptyState,
  AdminFilterTabs,
  AdminLoadError,
  AdminPageHeader,
  AdminPagination,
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
import EventFormDialog from "./EventFormDialog";
import { useConfirmCopy } from "./confirmCopy";
import { useToaster } from "@/components/ui/Toaster";
import { useAdminEvents } from "@/hooks/useAdminEvents";
import { adminDeleteEvent, adminUpdateEvent } from "@/lib/api/events";
import { isApiStatus } from "@/lib/api/client";
import { EVENT_STATUSES, type EventRecord, type EventStatus } from "@/types/event";
import {
  EVENT_CATEGORY_KEYS,
  EVENT_FORMAT_KEYS,
  EVENT_STATUS_TONES,
} from "@/lib/event-fields";
import {
  formatEventDate,
  formatEventTime,
  isUpcoming,
  timeZoneAbbreviation,
} from "@/lib/event-datetime";
import { localizedRegionName } from "@/lib/regions";
import { localeTags } from "@/i18n/routing";

type StatusTab = EventStatus | "all";

const TABS: readonly StatusTab[] = ["all", ...EVENT_STATUSES];

/** What a confirm dialog is currently asking about. */
type Pending =
  | { kind: "cancel"; event: EventRecord }
  | { kind: "delete"; event: EventRecord }
  | null;

const EventsManager = () => {
  const t = useTranslations("Admin.content.events");
  const tEvents = useTranslations("Events");
  const tProvinces = useTranslations("Provinces");
  const tag = localeTags[useLocale()];
  const confirms = useConfirmCopy();
  const [tab, setTab] = useState<StatusTab>("all");
  const [page, setPage] = useState(1);
  const { events, pagination, isLoading, isError, refreshRow, reload } =
    useAdminEvents(tab, page);
  const { showToast } = useToaster();

  const [editing, setEditing] = useState<EventRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  /*
    Bumped on every open, and used as the form dialog's `key`.

    That makes each opening a fresh mount, so the form seeds itself from
    `event` in its useState initialisers rather than reseeding in an effect.
    It also means reopening the SAME event after closing it unsaved shows the
    stored values again instead of the abandoned edits, which keying on the
    event's id alone would not.
  */
  const [formKey, setFormKey] = useState(0);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);

  const openForm = (target: EventRecord | null) => {
    setEditing(target);
    setFormKey((current) => current + 1);
    setFormOpen(true);
  };

  const changeTab = (next: StatusTab) => {
    setTab(next);
    // Page 4 of "all" is rarely page 4 of "draft", and landing past the end
    // shows an empty table that reads as "there are none".
    setPage(1);
  };

  /** Shared handling for every status change the row actions make. */
  const setStatus = async (
    event: EventRecord,
    patch: Parameters<typeof adminUpdateEvent>[1],
    success: string,
  ) => {
    setBusy(true);
    try {
      // The version this row was loaded with. If the event has been saved
      // since, by an edit or by another admin's click on the same row, the
      // API refuses with a 409 instead of applying this on top of something
      // nobody here has seen.
      const saved = await adminUpdateEvent(event._id, patch, event.__v);
      showToast({ type: "success", title: success, description: event.title });
      await refreshRow(saved);
      setPending((current) =>
        current?.event._id === event._id ? null : current,
      );
    } catch (caught) {
      // The same 409 the editor handles, from a one-click action. The honest
      // thing is to say what happened and refresh, which shows whatever the
      // other admin's change left behind and gives the row the version a
      // second try has to quote.
      if (isApiStatus(caught, 409)) {
        showToast({
          type: "error",
          title: t("toasts.conflictTitle"),
          description: t("toasts.conflictBody"),
        });
        const reloaded = await reload();
        // "Try again" has to work from where the admin is. A one-click
        // action is retried from the refreshed row. Cancel event is retried
        // from its dialog, which is still open with the reason typed into
        // it, so the dialog moves on to the reloaded copy and the next
        // confirm quotes the new version. It closes only when there is
        // nothing left to cancel: the event is gone from this view, or is no
        // longer published. Rows stay clickable while a request is out, so
        // the dialog open now may be about another event: that one is left
        // alone.
        const row = reloaded?.events.find(
          (candidate) => candidate._id === event._id,
        );
        setPending((current) => {
          if (current?.kind !== "cancel" || current.event._id !== event._id) {
            return current;
          }
          return row?.status === "published"
            ? { kind: "cancel", event: row }
            : null;
        });
      } else {
        showToast({
          type: "error",
          title: t("toasts.updateFailed"),
          description:
            caught instanceof Error ? caught.message : undefined,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (reason?: string) => {
    if (pending?.kind !== "cancel" || !reason) return;
    // cancellation_reason is refused unless status is cancelled in the SAME
    // body, so the two always travel together.
    await setStatus(
      pending.event,
      { status: "cancelled", cancellation_reason: reason },
      t("toasts.cancelled"),
    );
  };

  const handleDelete = async (reason?: string) => {
    if (pending?.kind !== "delete" || !reason) return;
    setBusy(true);
    try {
      await adminDeleteEvent(pending.event._id, reason);
      showToast({
        type: "success",
        title: t("toasts.deleted"),
        description: pending.event.title,
      });
      await reload();
      setPending(null);
    } catch (caught) {
      showToast({
        type: "error",
        title: t("toasts.deleteFailed"),
        description: caught instanceof Error ? caught.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const rowActions = (event: EventRecord): KebabAction[] => {
    const actions: KebabAction[] = [
      {
        label: t("actions.edit"),
        icon: HiOutlinePencilSquare,
        onClick: () => openForm(event),
      },
    ];

    if (event.status === "draft") {
      actions.push({
        label: t("actions.publish"),
        icon: HiOutlineArrowTopRightOnSquare,
        onClick: () =>
          setStatus(
            event,
            { status: "published" },
            t("toasts.published"),
          ),
      });
    }

    if (event.status === "published") {
      actions.push({
        label: t("actions.cancel"),
        icon: HiOutlineXCircle,
        danger: true,
        onClick: () => setPending({ kind: "cancel", event }),
      });
    }

    if (event.status === "cancelled") {
      actions.push({
        // Reinstating sends status alone. The controller clears
        // cancellation_reason itself whenever the status moves off cancelled,
        // so sending a null for it here would be redundant, and sending the
        // reason would be refused.
        label: t("actions.reinstate"),
        icon: HiOutlineArrowUturnLeft,
        onClick: () =>
          setStatus(
            event,
            { status: "published" },
            t("toasts.reinstated"),
          ),
      });
    }

    if (event.status !== "draft") {
      actions.push({
        label: t("actions.viewPublic"),
        icon: HiOutlineArrowTopRightOnSquare,
        onClick: () =>
          // The middleware adds the reader's language.
          window.open(`/events/${event._id}`, "_blank", "noopener"),
      });
    }

    actions.push({
      label: t("actions.delete"),
      icon: HiOutlineTrash,
      danger: true,
      onClick: () => setPending({ kind: "delete", event }),
    });

    return actions;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <button
            type="button"
            onClick={() => openForm(null)}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
          >
            <HiOutlinePlus className="w-4 h-4" aria-hidden="true" />
            {t("newEvent")}
          </button>
        }
      />

      <AdminFilterTabs
        label={t("statusLabel")}
        tabs={TABS.map((value) => ({ value, label: t(`tabs.${value}`) }))}
        value={tab}
        onChange={changeTab}
      />

      <AdminTablePanel>
        <AdminTable>
          <AdminTableHead>
            <AdminTableTh>{t("columns.event")}</AdminTableTh>
            <AdminTableTh>{t("columns.when")}</AdminTableTh>
            <AdminTableTh>{t("columns.where")}</AdminTableTh>
            {/* Its own column only from xl. Below that the category rides
                under the title: six columns need 816px, and between the
                sidebar and the page padding a 1024px window has 702 and a
                768px one has 718, so the Actions column, the only way to
                edit, publish, cancel or delete, sat off-screen behind a
                sideways scroll. Five columns fit both. */}
            <AdminTableTh className="hidden xl:table-cell">
              {t("columns.category")}
            </AdminTableTh>
            <AdminTableTh>{t("columns.status")}</AdminTableTh>
            <AdminTableTh align="right">{t("columns.actions")}</AdminTableTh>
          </AdminTableHead>
          <AdminTableBody>
            {isLoading
              ? Array.from({ length: 4 }).map((_, row) => (
                  // Written out here rather than through AdminRowSkeleton,
                  // which draws N identical cells and cannot hide one. With
                  // Category folded away below xl, six plain cells sat under
                  // five headers while the list loaded and every column
                  // shifted when the rows arrived. Same cell and bar as the
                  // shared skeleton, with the fourth cell hidden where the
                  // Category column is.
                  <tr key={row}>
                    {Array.from({ length: 6 }).map((_, cell) => (
                      <td
                        key={cell}
                        className={
                          cell === 3
                            ? "hidden xl:table-cell px-5 md:px-6 py-4"
                            : "px-5 md:px-6 py-4"
                        }
                      >
                        <div className="h-3.5 w-2/3 bg-gray-100 rounded animate-shimmer" />
                      </td>
                    ))}
                  </tr>
                ))
              : events.map((event) => {
                  // Every time in this table is rendered in the EVENT's zone,
                  // not the admin's. An admin in Vancouver checking a Toronto
                  // career fair has to see the hour it starts for the people
                  // attending it, or they cannot tell whether it is right.
                  const date = formatEventDate(
                    event.starts_at,
                    event.timezone,
                    tag,
                  );
                  const time = formatEventTime(
                    event.starts_at,
                    event.timezone,
                    tag,
                  );
                  const zone = timeZoneAbbreviation(
                    event.starts_at,
                    event.timezone,
                    tag,
                  );
                  const place =
                    [
                      event.city,
                      localizedRegionName(
                        tProvinces,
                        "Canada",
                        event.state_province,
                      ),
                    ]
                      .filter(Boolean)
                      .join(", ") || tEvents(EVENT_FORMAT_KEYS[event.format]);

                  return (
                    <AdminTableRow key={event._id}>
                      <AdminTableTd className="font-semibold text-gray-900">
                        <AdminClampedTitle>{event.title}</AdminClampedTitle>
                        {/* On its own line now. It used to trail the title
                            inline, which a clamped title, being a block,
                            no longer leaves room for. */}
                        {!isUpcoming(event.ends_at) && (
                          <span className="block text-xs font-normal text-gray-500">
                            {t("past")}
                          </span>
                        )}
                        <span className="block text-xs font-normal text-gray-500 xl:hidden">
                          {tEvents(EVENT_CATEGORY_KEYS[event.category])}
                        </span>
                      </AdminTableTd>
                      <AdminTableTd>
                        <span className="whitespace-nowrap">{date}</span>
                        <span className="block text-xs text-gray-500">
                          {time}
                          {zone ? ` ${zone}` : ""}
                        </span>
                      </AdminTableTd>
                      <AdminTableTd>{place}</AdminTableTd>
                      <AdminTableTd className="hidden xl:table-cell">
                        {tEvents(EVENT_CATEGORY_KEYS[event.category])}
                      </AdminTableTd>
                      <AdminTableTd>
                        <StatusPill tone={EVENT_STATUS_TONES[event.status]}>
                          {t(`pill.${event.status}`)}
                        </StatusPill>
                      </AdminTableTd>
                      <AdminTableTd align="right">
                        <KebabMenu actions={rowActions(event)} />
                      </AdminTableTd>
                    </AdminTableRow>
                  );
                })}
          </AdminTableBody>
        </AdminTable>

        {!isLoading && isError && (
          <AdminLoadError what={t("loadErrorWhat")} onRetry={() => reload()} />
        )}
        {!isLoading && !isError && events.length === 0 && (
          <AdminEmptyState
            title={
              tab === "all" ? t("emptyAllTitle") : t(`emptyTitle.${tab}`)
            }
            description={tab === "all" ? t("emptyAllBody") : t("emptyBody")}
            icon={HiOutlineCalendarDays}
          />
        )}
        <AdminPagination pagination={pagination} onPage={setPage} />
      </AdminTablePanel>

      <EventFormDialog
        key={formKey}
        open={formOpen}
        event={editing}
        onClose={() => setFormOpen(false)}
        onSaved={(message, saved) => {
          showToast({ type: "success", title: message });
          setFormOpen(false);
          // An edit replaces its row at once, new version included. A new
          // event has no row to replace and arrives with the revalidation.
          refreshRow(saved);
        }}
        // The dialog found a newer copy than the one this table handed it.
        // Whatever the admin does next in the dialog, the row behind it
        // should stop showing, and quoting, the old one.
        onReloaded={refreshRow}
      />

      <ConfirmDialog
        {...confirms.cancelEvent}
        open={pending?.kind === "cancel"}
        subject={pending?.event.title}
        busy={busy}
        onClose={() => (busy ? null : setPending(null))}
        onConfirm={handleCancel}
      />

      <ConfirmDialog
        {...confirms.deleteEvent}
        open={pending?.kind === "delete"}
        subject={pending?.event.title}
        busy={busy}
        onClose={() => (busy ? null : setPending(null))}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default EventsManager;
