"use client";
import React from "react";
import { useTranslations } from "next-intl";
import { CheckCircleIcon } from "@/components/ui/CheckCircleIcon";
import type { CompletionStatus } from "@/lib/profile-utils";
import { PANEL_SURFACE } from "./panelStyles";

interface ProfileCompletionCardProps {
  completion: CompletionStatus;
  onSectionClick?: (section: string) => void;
}

export const ProfileCompletionCard: React.FC<ProfileCompletionCardProps> = ({
  completion,
  onSectionClick,
}) => {
  const t = useTranslations("App.profile.completion");
  const { percentage, items, incompleteSections } = completion;

  const handleSectionClick = (field: string, scrollTo: string) => {
    const element = document.getElementById(scrollTo);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (onSectionClick) {
      onSectionClick(field);
    }
  };

  const isComplete = percentage === 100;

  return (
    <div className={`${PANEL_SURFACE} p-4 md:p-6 lg:mt-20`}>
      <div className="flex-1">
        <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-2">
          {t("title")}
        </h3>

        {/* Completion percentage and progress bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">
              {isComplete ? t("done") : t("inProgress")}
            </span>
            <span className="text-sm font-semibold text-gray-900">
              {t("percent", { percent: percentage })}
            </span>
          </div>
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isComplete
                  ? "bg-emerald-500"
                  : percentage >= 60
                    ? "bg-amber-500"
                    : "bg-primary"
              }`}
              style={{ width: `${percentage}%` }}
              role="progressbar"
              aria-valuenow={percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t("barAria", { percent: percentage })}
            />
          </div>
        </div>

        {/* Section list */}
        <div className="space-y-2 mb-4">
          {items.map((item) => (
            <button
              key={item.field}
              onClick={() =>
                !item.isComplete &&
                handleSectionClick(item.field, item.scrollTo)
              }
              className={`flex items-center gap-2 text-sm w-full text-left ${
                item.isComplete
                  ? "text-gray-500 cursor-default"
                  : "text-gray-700 hover:text-primary cursor-pointer"
              }`}
              disabled={item.isComplete}
              aria-label={t(item.isComplete ? "itemDone" : "itemTodo", {
                label: t(`fields.${item.field}`),
              })}
            >
              {item.isComplete ? (
                <CheckCircleIcon color="green" size={18} className="shrink-0" />
              ) : (
                <span aria-hidden="true" className="w-3 h-3 rounded-full bg-gray-300 shrink-0" />
              )}
              <span className={item.isComplete ? "line-through" : ""}>
                {t(`fields.${item.field}`)}
              </span>
            </button>
          ))}
        </div>

        {/* Action button or success message */}
        {isComplete ? (
          <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
            <CheckCircleIcon color="green" size={18} className="shrink-0" />
            <span className="text-sm font-medium text-green-800">
              {t("allDone")}
            </span>
          </div>
        ) : (
          <button
            onClick={() => {
              if (incompleteSections.length > 0) {
                const first = items.find((i) => !i.isComplete);
                if (first) handleSectionClick(first.field, first.scrollTo);
              }
            }}
            className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors font-medium text-sm cursor-pointer"
            aria-label={t("ctaAria")}
          >
            {t("cta")}
          </button>
        )}
      </div>
    </div>
  );
};
