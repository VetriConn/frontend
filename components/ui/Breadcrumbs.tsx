"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { Messages } from "@/messages/en";
import { HiOutlineChevronRight, HiOutlineHome } from "react-icons/hi2";

type CrumbKey = keyof Messages["Shared"]["breadcrumbs"];

// Route segments to catalogue keys. The words are the SAME ones the nav uses,
// so a page never wears one name in the menu and another in the breadcrumb.
const ROUTE_KEYS: Record<string, CrumbKey> = {
  dashboard: "dashboard",
  profile: "profile",
  settings: "settings",
  "find-jobs": "findJobs",
  "applied-jobs": "appliedJobs",
  "saved-jobs": "savedJobs",
  "saved-searches": "savedSearches",
  "application-drafts": "applicationDrafts",
  notifications: "notifications",
  community: "community",
  inbox: "inbox",
  companies: "companies",
  apply: "apply",
  "post-job": "postJob",
  postings: "postings",
  drafts: "drafts",
  applications: "applications",
  billing: "billing",
};

export const Breadcrumbs: React.FC = () => {
  const t = useTranslations("Shared.breadcrumbs");
  const pathname = usePathname();

  // Only show breadcrumbs within /dashboard sub-pages
  if (!pathname || pathname === "/dashboard") return null;

  const segments = pathname.split("/").filter(Boolean);
  // segments: ["dashboard", "profile"], ["dashboard", "applied-jobs"], etc.

  if (segments.length < 2) return null;

  // Build breadcrumb items
  const crumbs = segments.map((segment, index) => {
    const href = "/" + segments.slice(0, index + 1).join("/");
    // A detail route's id segment (Mongo ObjectId or similar) must not be
    // title-cased into the trail as gibberish.
    if (/^[0-9a-f]{24}$/i.test(segment)) {
      return { href, label: t("details"), isLast: index === segments.length - 1 };
    }
    const key = ROUTE_KEYS[segment];
    const label = key
      ? t(key)
      : segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const isLast = index === segments.length - 1;

    return { href, label, isLast };
  });

  return (
    <nav aria-label={t("label")} className="bg-red-50 border-b border-red-100">
      <div className="max-w-7xl mx-auto px-6 lg:px-4 py-2.5">
        <ol className="flex items-center gap-1.5 text-sm">
          {crumbs.map((crumb, index) => (
            <li key={crumb.href} className="inline-flex items-center gap-1.5">
              {index > 0 && (
                <HiOutlineChevronRight
                  className="w-3 h-3 md:w-4 md:h-4 text-gray-400 shrink-0"
                  aria-hidden="true"
                />
              )}
              {crumb.isLast ? (
                <span className="text-gray-900 font-medium inline-flex items-center gap-1.5" aria-current="page">
                  {index === 0 && (
                    <HiOutlineHome className="w-4 h-4 md:w-5 md:h-5 text-gray-500" />
                  )}
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href}
                  className="text-gray-500 hover:text-primary transition-colors inline-flex items-center gap-1.5"
                >
                  {index === 0 && (
                    <HiOutlineHome className="w-4 h-4 md:w-5 md:h-5" />
                  )}
                  {crumb.label}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
};
