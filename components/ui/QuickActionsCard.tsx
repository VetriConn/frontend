"use client";
import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { HiOutlineBriefcase } from "react-icons/hi2";
import {
  HiOutlineCog6Tooth,
  HiOutlineHeart,
  HiOutlineChevronRight,
  HiOutlineClipboardDocument,
} from "react-icons/hi2";
import { PANEL_SURFACE } from "./panelStyles";

interface QuickAction {
  label: string;
  subtitle: string;
  href: string;
  icon: React.ReactNode;
}

interface QuickActionsCardProps {
  appliedJobsCount?: number;
  savedJobsCount?: number;
}

export const QuickActionsCard: React.FC<QuickActionsCardProps> = ({
  appliedJobsCount = 0,
  savedJobsCount = 0,
}) => {
  const t = useTranslations("App.search.quickActions");

  const quickActions: QuickAction[] = [
    {
      label: t("settings"),
      subtitle: t("settingsBody"),
      href: "/dashboard/settings",
      icon: (
        <HiOutlineCog6Tooth className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
      ),
    },
    {
      label: t("applied"),
      subtitle: t("appliedCount", { count: appliedJobsCount }),
      href: "/dashboard/applied-jobs",
      icon: (
        <HiOutlineBriefcase className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
      ),
    },
    {
      label: t("saved"),
      subtitle: t("savedCount", { count: savedJobsCount }),
      href: "/dashboard/saved-jobs",
      icon: <HiOutlineHeart className="w-5 h-5 md:w-6 md:h-6 text-red-500" />,
    },
    {
      label: t("drafts"),
      subtitle: t("draftsBody"),
      href: "/dashboard/application-drafts",
      icon: (
        <HiOutlineClipboardDocument className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
      ),
    },
  ];
  return (
    <div className={`${PANEL_SURFACE} p-4 md:p-6 hidden lg:block`}>
      <div className="flex-1">
        <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-4">
          {t("title")}
        </h3>

        <div className="flex flex-col gap-2">
          {quickActions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="inline-flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors group"
              aria-label={action.label}
            >
              <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0">
                {action.icon}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-semibold text-gray-900 block group-hover:text-red-600 transition-colors">
                  {action.label}
                </span>
                <span className="text-xs text-gray-500">{action.subtitle}</span>
              </div>
              <HiOutlineChevronRight className="w-4 h-4 md:w-5 md:h-5 text-gray-400 flex-shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
