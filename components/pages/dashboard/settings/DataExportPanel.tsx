"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import {
  HiOutlineArrowDownTray,
  HiOutlineExclamationTriangle,
} from "react-icons/hi2";
import { useFormatter, useTranslations } from "next-intl";
import {
  requestDataExport,
  getDataExportStatus,
  dataExportDownloadUrl,
  type DataExportRecord,
} from "@/lib/api";
import { errorSentence } from "@/lib/api/client";
import { useToaster } from "@/components/ui/Toaster";

/**
 * Requesting and downloading a data archive.
 *
 * Building one reads every collection the account touches and pulls its files
 * out of storage, so it happens in the background and this panel reports on
 * it. The states are: never asked, being built, ready, failed, expired — and
 * the panel has to be honest about which one you are in, because "Download
 * started" over a request that has not finished is how people conclude the
 * feature is broken.
 */

/** While a build is running. Slow enough to be polite, fast enough to feel live. */
const POLL_INTERVAL_MS = 5000;

/** A build that has not moved in this long has almost certainly died. */
const POLL_CEILING_MS = 15 * 60 * 1000;

const IN_PROGRESS: DataExportRecord["status"][] = ["requested", "building"];

const SIZE_UNITS = ["bytes", "kilobytes", "megabytes", "gigabytes"] as const;

export default function DataExportPanel() {
  const t = useTranslations("App.settings");
  const format = useFormatter();
  const { showToast } = useToaster();

  const formatBytes = (bytes?: number): string => {
    if (!bytes) return "";
    const order = Math.min(
      SIZE_UNITS.length - 1,
      Math.floor(Math.log(bytes) / Math.log(1024)),
    );
    const digits = order ? 1 : 0;
    const value = format.number(bytes / 1024 ** order, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: false,
    });
    return t(`dataExport.sizes.${SIZE_UNITS[order]}`, { value });
  };

  const formatDate = (value: string): string =>
    format.dateTime(new Date(value), {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const [record, setRecord] = useState<DataExportRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRequesting, setIsRequesting] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const pollStartedAt = useRef<number | null>(null);

  const refresh = useCallback(async (): Promise<DataExportRecord | null> => {
    const response = await getDataExportStatus();
    const next = response.data ?? null;
    setRecord(next);
    return next;
  }, []);

  useEffect(() => {
    refresh()
      .catch(() => {
        // A status read that fails leaves the panel in its "never asked"
        // state, which is the safe wrong answer: the worst outcome is
        // someone requesting an archive they already have, and the API
        // answers that by handing back the existing one.
      })
      .finally(() => setIsLoading(false));
  }, [refresh]);

  /**
   * Poll while a build is running, so `ready` arrives without a manual
   * reload. The ceiling matters: without it, a worker that died leaves this
   * tab requesting every five seconds for as long as the page is open.
   */
  useEffect(() => {
    if (!record || !IN_PROGRESS.includes(record.status)) {
      pollStartedAt.current = null;
      return;
    }

    pollStartedAt.current ??= Date.now();

    const timer = setInterval(() => {
      if (
        pollStartedAt.current &&
        Date.now() - pollStartedAt.current > POLL_CEILING_MS
      ) {
        clearInterval(timer);
        return;
      }
      void refresh().catch(() => undefined);
    }, POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [record, refresh]);

  /**
   * The ready email links here with ?export=<id>. Read from the location
   * directly rather than useSearchParams, which would force a Suspense
   * boundary on a page that otherwise does not need one.
   */
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("export");
    if (!requested) return;

    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlight(true);
    const timer = setTimeout(() => setHighlight(false), 2400);
    return () => clearTimeout(timer);
  }, [isLoading]);

  const handleRequest = async () => {
    setIsRequesting(true);
    try {
      const response = await requestDataExport();
      setRecord(response.data);
      showToast({
        type: "success",
        title: t("dataExport.requestedTitle"),
        description: response.message,
      });
    } catch (err) {
      showToast({
        type: "error",
        title: t("dataExport.requestFailedTitle"),
        description: errorSentence(err, t("dataExport.requestFailedBody"),
        ),
      });
    } finally {
      setIsRequesting(false);
    }
  };

  const status = record?.status;
  const building = !!status && IN_PROGRESS.includes(status);
  const ready = status === "ready";

  return (
    <div
      ref={panelRef}
      className={clsx(
        "flex items-start gap-3.5 rounded-xl transition-colors duration-500",
        highlight && "bg-amber-50/70 ring-1 ring-amber-200 p-4 -m-4",
      )}
    >
      <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0 mt-0.5">
        <HiOutlineArrowDownTray className="w-5 h-5 text-primary" />
      </div>

      <div className="min-w-0 flex-1">
        <h4 className="text-sm font-semibold text-gray-900 mb-1">
          {t("dataExport.heading")}
        </h4>
        <p className="text-sm text-gray-600 leading-relaxed mb-3">
          {t("dataExport.body")}
        </p>

        {isLoading ? (
          <div className="h-10 w-48 rounded-lg bg-gray-100 animate-pulse" />
        ) : (
          <>
            {building && (
              <div className="mb-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                <p className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <span className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
                  {t("dataExport.buildingTitle")}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {t("dataExport.buildingBody")}
                </p>
              </div>
            )}

            {ready && (
              <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3">
                <p className="text-sm font-medium text-emerald-900">
                  {t("dataExport.readyTitle")}
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  {[
                    formatBytes(record?.size_bytes),
                    record?.expires_at
                      ? t("dataExport.availableUntil", {
                          date: formatDate(record.expires_at),
                        })
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {record?.is_partial && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-800">
                    <HiOutlineExclamationTriangle className="w-4 h-4 shrink-0 mt-px" />
                    <span>
                      {t("dataExport.omitted", {
                        count: record.omitted_count ?? 0,
                      })}
                    </span>
                  </p>
                )}
              </div>
            )}

            {status === "failed" && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50/60 px-4 py-3">
                <p className="text-sm font-medium text-red-900">
                  {t("dataExport.failedTitle")}
                </p>
                <p className="mt-1 text-xs text-red-800">
                  {t("dataExport.failedBody")}
                </p>
              </div>
            )}

            {status === "expired" && (
              <p className="mb-3 text-sm text-gray-500">
                {t("dataExport.expired")}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {ready && record && (
                // A plain link, not a fetch: the endpoint redirects to a
                // signed storage URL, and fetching it would pull the whole
                // archive through this tab's memory for no reason.
                <a
                  href={dataExportDownloadUrl(record.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white font-semibold text-sm rounded-lg hover:bg-primary-hover transition-colors"
                >
                  <HiOutlineArrowDownTray className="w-4 h-4" />
                  {t("dataExport.download")}
                </a>
              )}

              <button
                onClick={handleRequest}
                disabled={isRequesting || building}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 font-semibold text-sm rounded-lg hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRequesting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
                    {t("dataExport.requesting")}
                  </>
                ) : ready ? (
                  t("dataExport.requestNew")
                ) : status === "failed" ? (
                  t("dataExport.tryAgain")
                ) : (
                  t("dataExport.request")
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
