"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { HiOutlineMapPin } from "react-icons/hi2";
import {
  HiOutlinePencilSquare,
  HiOutlineCamera,
  HiOutlineEye,
} from "react-icons/hi2";
import { CheckCircleIcon } from "@/components/ui/CheckCircleIcon";
import { Avatar } from "@/components/ui/Avatar";
import {
  JobSeekingStatusBadge,
  type JobSeekingStatus,
} from "@/components/ui/JobSeekingStatusBadge";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

// The badge and its statuses live in one place now — this file and
// ProfilePreviewDialog each carried their own copy, already disagreeing about
// what `none` should read as, and both drew the indicator with emoji.
export type { JobSeekingStatus };

interface ProfileHeaderProps {
  name: string;
  avatar?: string;
  location?: string;
  bio?: string;
  jobTitle?: string;
  jobSeekingStatus?: JobSeekingStatus;
  completionPercentage: number;
  onEditProfile: () => void;
  onPreview?: () => void;
  onChangePhoto?: () => void;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  name,
  avatar,
  location,
  bio,
  jobTitle,
  jobSeekingStatus,
  completionPercentage,
  onEditProfile,
  onPreview,
  onChangePhoto,
}) => {
  const t = useTranslations("App.profile.header");

  // Color-coded badge based on completion
  const badgeColor =
    completionPercentage === 100
      ? "bg-emerald-50 text-emerald-700"
      : completionPercentage >= 60
        ? "bg-amber-50 text-amber-700"
        : "bg-red-50 text-gray-700";
  const badgeIconColor =
    completionPercentage === 100
      ? "green"
      : completionPercentage >= 60
        ? "orange"
        : "red";

  return (
    <div className="space-y-6">
      {/* Page Title Section */}
      <div>
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 mb-1">
          {t("heading")}
        </h1>
        <p className="text-gray-500 text-sm md:text-base">
          {t("subheading")}
        </p>
      </div>

      {/* Profile Card */}
      <div className={`${PANEL_SURFACE} p-4 md:p-6`}>
        <div className="flex flex-col sm:flex-row gap-5">
          {/* Avatar with camera overlay */}
          <div className="shrink-0 flex justify-center sm:justify-start">
            <button
              type="button"
              onClick={onChangePhoto}
              className="group relative w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              aria-label={t("changePhoto")}
            >
              <Avatar
                src={avatar}
                name={name}
                size={96}
                className="w-full h-full border-2 border-red-100"
              />
              {/* Camera hover overlay */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 rounded-full flex items-center justify-center transition-all duration-200">
                <HiOutlineCamera className="w-5 h-5 md:w-6 md:h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
              </div>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0 text-center sm:text-left">
            {/* Name Row with Completion Badge */}
            <div className="flex justify-between flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-1">
              <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-1">
                {name}
              </h2>

              {/* Completion Badge */}
              <div
                className={`inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-1 rounded-full ${badgeColor}`}
              >
                <CheckCircleIcon
                  color={badgeIconColor as "red" | "green" | "orange"}
                  size={16}
                  className="shrink-0"
                />
                <span className="text-sm font-medium">
                  {completionPercentage === 100
                    ? t("complete")
                    : t("percentComplete", { percent: completionPercentage })}
                </span>
              </div>
            </div>

            {/* Job-Seeking Status Badge */}
            {jobSeekingStatus && jobSeekingStatus !== "none" && (
              <div className="flex justify-center sm:justify-start mb-1.5">
                <JobSeekingStatusBadge status={jobSeekingStatus} />
              </div>
            )}

            {/* Job Title */}
            {jobTitle && (
              <p className="text-gray-600 text-sm font-medium mb-1.5">
                {jobTitle}
              </p>
            )}

            {/* Location */}
            {location && (
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-gray-500 text-sm mb-3">
                <HiOutlineMapPin className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
                <span>{location}</span>
              </div>
            )}

            {/* Bio */}
            {bio ? (
              <p className="text-xs md:text-sm text-gray-600 leading-relaxed mb-4">
                {bio}
              </p>
            ) : (
              <p className="text-xs md:text-sm text-gray-400 italic mb-4">
                {t("noBio")}
              </p>
            )}

            {/* Profile Actions */}
            <div className="flex items-center gap-2 md:gap-3 flex-wrap">
              <button
                onClick={onEditProfile}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 md:px-5 md:py-2.5 min-h-[44px] bg-white border border-gray-300 rounded-full text-sm md:text-base font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-colors cursor-pointer"
                aria-label={t("editProfileAria")}
              >
                <HiOutlinePencilSquare className="w-4 h-4 md:w-5 md:h-5" />
                {t("editProfile")}
              </button>
              {onPreview && (
                <button
                  onClick={onPreview}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 md:px-5 md:py-2.5 min-h-[44px] bg-white border border-gray-300 rounded-full text-sm md:text-base font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-colors cursor-pointer"
                  aria-label={t("previewAria")}
                >
                  <HiOutlineEye className="w-4 h-4 md:w-5 md:h-5" />
                  {t("preview")}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
