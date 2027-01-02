"use client";
import React from "react";
import { useTranslations } from "next-intl";
import { HiOutlineExclamationTriangle, HiOutlineArrowPath } from "react-icons/hi2";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

/**
 * The panel a page shows when its data would not load.
 *
 * There was a `showRetry` prop alongside `onRetry`, defaulting to true, and
 * no caller ever set it. Two props were asking one question: whether to offer
 * the button. Handing over `onRetry` is the answer, and a caller with nothing
 * to retry simply leaves it out.
 */
export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  onRetry,
}) => {
  const t = useTranslations("Shared.errorState");
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] py-12 px-8 text-center tablet:min-h-[300px] tablet:py-8 tablet:px-4">
      <div className="max-w-lg w-full">
        <div className="mb-6">
          <HiOutlineExclamationTriangle className="text-6xl text-amber-500 opacity-80 tablet:text-5xl" />
        </div>
        <h2 className="text-xl md:text-3xl font-semibold text-gray-700 mb-3 tablet:text-xl">{title ?? t("title")}</h2>
          <p className="text-sm md:text-base text-gray-500 leading-relaxed mb-8 tablet:text-sm">{message ?? t("message")}</p>
        {onRetry && (
          <button className="inline-flex items-center gap-2 bg-primary text-white border-none py-3 px-6 rounded-lg text-sm font-medium cursor-pointer transition-all duration-200 hover:bg-primary-hover hover:-translate-y-0.5 active:translate-y-0" onClick={onRetry}>
            <HiOutlineArrowPath className="w-4 h-4 md:w-5 md:h-5" /> {t("retry")}
          </button>
        )}
      </div>
    </div>
  );
};
