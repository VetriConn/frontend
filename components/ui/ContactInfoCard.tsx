"use client";
import React from "react";
import { useTranslations } from "next-intl";
import { HiOutlinePhone } from "react-icons/hi2";
import {
  HiOutlineEnvelope,
  HiOutlineMapPin,
  HiOutlinePencilSquare,
} from "react-icons/hi2";
import { PANEL_SURFACE } from "./panelStyles";

interface ContactInfoCardProps {
  phoneNumber?: string;
  location?: string;
  email: string;
  onEdit: () => void;
}

export const ContactInfoCard: React.FC<ContactInfoCardProps> = ({
  phoneNumber,
  location,
  email,
  onEdit,
}) => {
  const t = useTranslations("App.profile.contactCard");
  const tCommon = useTranslations("App.profile.common");

  return (
    <div
      id="contact-info-card"
      className={`${PANEL_SURFACE} p-4 md:p-6`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <HiOutlineEnvelope className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
          <h2 className="text-lg md:text-xl font-bold text-gray-900">
            {t("title")}
          </h2>
        </div>
        <button
          onClick={onEdit}
          className="flex items-center gap-1.5 px-4 py-2 md:px-5 md:py-2.5 min-h-[44px] bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium text-sm md:text-base"
          aria-label={t("editAria")}
        >
          <HiOutlinePencilSquare className="w-4 h-4 md:w-5 md:h-5" />
          {tCommon("edit")}
        </button>
      </div>

      <div className="space-y-4">
        {/* Phone Number */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
            <HiOutlinePhone className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-500 block mb-1">
              {t("phone")}
            </label>
            <p className="text-base text-gray-900 font-medium">
              {phoneNumber || tCommon("notProvided")}
            </p>
          </div>
        </div>

        {/* Email (Read-only with tooltip) */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
            <HiOutlineEnvelope className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
          </div>
          {/* min-w-0 because a flex item defaults to min-width:auto, and
              break-all because browsers offer no soft-wrap opportunity inside
              an email address. Without both, a long address overflows the
              card rather than wrapping once the text grows. */}
          <div className="flex-1 min-w-0">
            <label className="text-sm font-medium text-gray-500 block mb-1">
              {t("email")}
            </label>
            <p className="text-base text-gray-900 font-medium break-all">
              {email}
            </p>
          </div>
        </div>

        {/* Location */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
            <HiOutlineMapPin className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-500 block mb-1">
              {t("location")}
            </label>
            <p className="text-base text-gray-900 font-medium">
              {location || tCommon("notProvided")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
