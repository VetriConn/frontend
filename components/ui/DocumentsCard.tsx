"use client";
import React from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineArrowUpTray,
  HiOutlineArrowDownTray,
  HiOutlineTrash,
  HiOutlineDocumentText,
} from "react-icons/hi2";
import { UserDocument } from "@/types/api";
import { localizedDay } from "@/lib/date-utils";
import { PANEL_SURFACE } from "./panelStyles";

interface DocumentsCardProps {
  documents: UserDocument[];
  onUpload: () => void;
  onDownload?: (doc: UserDocument) => void;
  onDelete?: (doc: UserDocument) => void;
  /**
   * Required, and it did not used to be. The name sat behind `onView ? … : …`
   * with a plain-text arm for callers that had no viewer, and the one caller
   * this card has always passed a viewer, so that arm never rendered. Two
   * versions of the same line, only one of them reachable, and only one of
   * them kept up to date: the dead one still truncated the filename on a
   * single line, which is the bug the live one was widened to fix.
   */
  onView: (doc: UserDocument) => void;
  isUploading?: boolean;
  deletingDocId?: string;
}

export const DocumentsCard: React.FC<DocumentsCardProps> = ({
  documents,
  onUpload,
  onDownload,
  onDelete,
  onView,
  isUploading = false,
  deletingDocId,
}) => {
  const t = useTranslations("App.profile.documents");
  const tCommon = useTranslations("App.profile.common");
  const format = useFormatter();

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes < 1024) return tCommon("fileSizeBytes", { size: String(bytes) });
    if (bytes < 1024 * 1024) return tCommon("fileSizeKb", { size: String(Math.round(bytes / 1024)) });
    return tCommon("fileSizeMb", {
      size: format.number(bytes / (1024 * 1024), {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
    });
  };

  // Sort by most recently uploaded first
  const sortedDocuments = [...documents].sort((a, b) => {
    const dateA = a.upload_date ? new Date(a.upload_date).getTime() : 0;
    const dateB = b.upload_date ? new Date(b.upload_date).getTime() : 0;
    return dateB - dateA;
  });

  const hasDocuments = sortedDocuments.length > 0;

  return (
    <div
      id="documents-card"
      className={`${PANEL_SURFACE} p-4 md:p-6`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <HiOutlineDocumentText className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
          <h2 className="text-lg md:text-xl font-bold text-gray-900">
            {t("title")}
          </h2>
        </div>
        <button
          onClick={onUpload}
          disabled={isUploading}
          className="flex items-center gap-1.5 px-4 py-2 md:px-5 md:py-2.5 min-h-[44px] bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium text-sm md:text-base disabled:opacity-50"
          aria-label={t("uploadAria")}
        >
          {isUploading ? (
            <div className="w-4 h-4 border-2 border-red-700 border-t-transparent rounded-full animate-spin" />
          ) : (
            <HiOutlineArrowUpTray className="w-4 h-4 md:w-5 md:h-5" />
          )}
          {isUploading ? t("uploading") : t("upload")}
        </button>
      </div>

      {hasDocuments ? (
        <div className="space-y-4">
          {sortedDocuments.map((doc, index) => {
            const isDeleting = deletingDocId === doc._id;
            return (
              <div key={doc._id || index} className="flex items-center gap-4">
                {/* File icon */}
                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                  <HiOutlineDocumentText className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
                </div>

                {/* File info */}
                <button
                  onClick={() => onView(doc)}
                  className="flex-1 min-w-0 text-left group focus:outline-none cursor-pointer"
                  title={t("view", { name: doc.name })}
                >
                  {/* Two lines rather than one truncated one. The action
                      pair beside this holds a fixed width that does not
                      scale, so at 125% the name column shrinks while the
                      name grows, and "Resume_2024_Final.pdf" lost the part
                      that says what it is. */}
                  <h3 className="text-sm md:text-base font-medium text-gray-700 group-hover:text-red-600 transition-colors line-clamp-2 break-words">
                    {doc.name}
                  </h3>
                  <p className="text-xs text-gray-400 group-hover:text-red-500/80 transition-colors">
                    {formatFileSize(doc.file_size)}
                    {doc.upload_date && (
                      <>
                        {doc.file_size ? " • " : ""}
                        {t("uploaded", {
                          date: localizedDay(format.dateTime, doc.upload_date),
                        })}
                      </>
                    )}
                  </p>
                </button>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {isDeleting ? (
                    <div 
                      className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin mr-3"
                      aria-label={t("deleting")}
                    />
                  ) : (
                    <>
                      <button
                        onClick={() => onDownload?.(doc)}
                        className="p-2 min-h-[44px] min-w-[44px] text-gray-400 hover:text-gray-600 transition-colors flex items-center justify-center"
                        aria-label={t("download", { name: doc.name })}
                      >
                        <HiOutlineArrowDownTray className="w-5 h-5 md:w-6 md:h-6" />
                      </button>
                      <button
                        onClick={() => onDelete?.(doc)}
                        className="p-2 min-h-[44px] min-w-[44px] text-gray-400 hover:text-red-500 transition-colors flex items-center justify-center"
                        aria-label={tCommon("deleteItem", { name: doc.name })}
                      >
                        <HiOutlineTrash className="w-5 h-5 md:w-6 md:h-6" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8">
          <HiOutlineDocumentText className="w-8 h-8 md:w-12 md:h-12 text-gray-300 mx-auto mb-2" />
          <p className="text-gray-500 text-sm mb-1">{t("empty")}</p>
          <p className="text-gray-400 text-xs">
            {t("emptyHint")}
          </p>
        </div>
      )}

      {/* Accepted file types footer */}
      <p className="text-xs text-gray-400 italic mt-4">
        {t("accepted")}
      </p>
    </div>
  );
};
