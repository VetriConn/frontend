"use client";
import React from "react";
import { useTranslations } from "next-intl";
import {
  HiOutlinePlus,
  HiOutlineAcademicCap,
  HiOutlinePencilSquare,
  HiOutlineTrash,
} from "react-icons/hi2";
import { Education } from "@/types/api";
import { PANEL_SURFACE } from "./panelStyles";

interface EducationCardProps {
  education: Education[];
  onAdd: () => void;
  onEdit?: (index: number) => void;
  onDelete?: (index: number) => void;
}

export const EducationCard: React.FC<EducationCardProps> = ({
  education,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const t = useTranslations("App.profile.education");
  const tCommon = useTranslations("App.profile.common");

  const formatYears = (start?: string, end?: string) => {
    if (!start) return end ?? "";
    if (!end) return tCommon("rangeToPresent", { start });
    return tCommon("range", { start, end });
  };

  // Sort by most recent first (end_year descending, no end_year = current/most recent)
  // Preserve original indices so edit/delete callbacks reference the correct item
  const sortedEducation = education
    .map((edu, originalIndex) => ({ ...edu, _originalIndex: originalIndex }))
    .sort((a, b) => {
      const endA = a.end_year ? parseInt(a.end_year, 10) : Infinity;
      const endB = b.end_year ? parseInt(b.end_year, 10) : Infinity;
      if (endA !== endB) return endB - endA;
      const startA = a.start_year ? parseInt(a.start_year, 10) : 0;
      const startB = b.start_year ? parseInt(b.start_year, 10) : 0;
      return startB - startA;
    });

  const hasEducation = sortedEducation.length > 0;

  return (
    <div
      id="education-card"
      className={`${PANEL_SURFACE} p-4 md:p-6`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <HiOutlineAcademicCap className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
          <h2 className="text-lg md:text-xl font-bold text-gray-900">
            {t("title")}
          </h2>
        </div>
        <button
          onClick={onAdd}
          className="flex items-center gap-1.5 px-4 py-2 md:px-5 md:py-2.5 min-h-[44px] bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium text-sm md:text-base"
          aria-label={t("add")}
        >
          <HiOutlinePlus className="w-4 h-4 md:w-5 md:h-5" />
          {t("add")}
        </button>
      </div>

      {hasEducation ? (
        <div className="space-y-6">
          {sortedEducation.map((edu, index) => (
            <div
              key={index}
              className="flex gap-4 md:gap-6 pb-6 border-b border-gray-100 last:border-b-0 last:pb-0"
            >
              {/* Icon */}
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                <HiOutlineAcademicCap className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
              </div>

              {/* Content */}
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base md:text-lg font-bold text-gray-900">
                      {edu.institution}
                    </h3>
                    <p className="text-sm text-gray-600 mt-0.5">
                      {edu.field_of_study
                        ? t("degreeOfField", {
                            degree: edu.degree,
                            field: edu.field_of_study,
                          })
                        : edu.degree}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-4">
                    <button
                      onClick={() => onEdit?.(edu._originalIndex)}
                      className="p-1.5 min-h-[44px] min-w-[44px] text-gray-400 hover:text-gray-600 transition-colors rounded-md hover:bg-gray-100 flex items-center justify-center"
                      aria-label={tCommon("editItem", { name: edu.institution })}
                    >
                      <HiOutlinePencilSquare className="w-5 h-5 md:w-6 md:h-6" />
                    </button>
                    <button
                      onClick={() => onDelete?.(edu._originalIndex)}
                      className="p-1.5 min-h-[44px] min-w-[44px] text-gray-400 hover:text-red-500 transition-colors rounded-md hover:bg-gray-100 flex items-center justify-center"
                      aria-label={tCommon("deleteItem", { name: edu.institution })}
                    >
                      <HiOutlineTrash className="w-5 h-5 md:w-6 md:h-6" />
                    </button>
                  </div>
                </div>

                {(edu.start_year || edu.end_year) && (
                  <p className="text-sm text-gray-400 mt-0.5">
                    {formatYears(edu.start_year, edu.end_year)}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8">
          <HiOutlineAcademicCap className="w-8 h-8 md:w-12 md:h-12 text-gray-300 mx-auto mb-2" />
          <p className="text-gray-500 text-sm mb-1">{t("empty")}</p>
          <p className="text-gray-400 text-xs">
            {t("emptyHint")}
          </p>
        </div>
      )}
    </div>
  );
};
