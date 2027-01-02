"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  HiOutlineSquares2X2,
  HiOutlineBriefcase,
  HiOutlineBuildingOffice2,
  HiOutlineUsers,
  HiOutlineChatBubbleLeftRight,
  HiOutlineChevronDown,
  HiOutlineXMark,
  HiOutlineLifebuoy,
  HiOutlineUserGroup,
  HiOutlineFlag,
} from "react-icons/hi2";
import { useUserProfile } from "@/hooks/useUserProfile";
import { isSuperAdmin, canSeeAdminSurface } from "@/lib/admin-permissions";
import type { Messages } from "@/messages/en";

interface AdminSidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

type NavKey = keyof Messages["Admin"]["people"]["sidebar"]["items"];

interface NavItem {
  label: NavKey;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { label: NavKey; href: string }[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "dashboard",
    href: "/admin",
    icon: HiOutlineSquares2X2,
  },
  {
    // One page; moderation state is a filter on the table, not sub-routes.
    label: "jobs",
    href: "/admin/jobs",
    icon: HiOutlineBriefcase,
  },
  {
    // One page; standing is a filter on the table, not four sub-routes.
    label: "companies",
    href: "/admin/companies",
    icon: HiOutlineBuildingOffice2,
  },
  {
    label: "users",
    href: "/admin/users",
    icon: HiOutlineUsers,
  },
  {
    label: "reports",
    href: "/admin/reports",
    icon: HiOutlineFlag,
  },
  {
    /*
      The social half of the product, in one group.

      Posts, events and news are three different jobs, but they are the three
      surfaces that are not the job board, and the public site groups them the
      same way at /community. Three flat entries in a row of nine read as
      three unrelated queues.

      "Posts" is a child even though it is the parent's own href, because a
      group's label is a toggle and not a link: without it the moderation
      queue would have no way in from the sidebar. Each of the three is
      super_admin and moderator in SURFACE_TIERS, so the grouping gives nobody
      a route they could not already reach.
    */
    label: "community",
    href: "/admin/community",
    icon: HiOutlineChatBubbleLeftRight,
    children: [
      { label: "posts", href: "/admin/community" },
      { label: "events", href: "/admin/events" },
      { label: "news", href: "/admin/news" },
    ],
  },
  {
    label: "support",
    href: "/admin/support",
    icon: HiOutlineLifebuoy,
  },
];

const SUPER_ADMIN_NAV: NavItem[] = [
  {
    label: "team",
    href: "/admin/team",
    icon: HiOutlineUserGroup,
  },
];

const AdminSidebar = ({ isMobileOpen, onCloseMobile }: AdminSidebarProps) => {
  const t = useTranslations("Admin.people.sidebar");
  const pathname = usePathname();
  const { userProfile } = useUserProfile();
  const isSuper = isSuperAdmin(userProfile);

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(href + "/");
  };

  /*
    Open the group the current route is in.

    This used to read `pathname.startsWith("/admin/jobs") ? "Jobs" : null`,
    which was left behind when Jobs stopped having children: it named a group
    that no longer existed, so no group ever opened by itself. Derived from
    the items now, so it cannot go stale again.
  */
  const [openGroup, setOpenGroup] = useState<string | null>(
    () =>
      NAV_ITEMS.find((item) =>
        item.children?.some(
          (child) =>
            pathname === child.href || pathname.startsWith(child.href + "/"),
        ),
      )?.label ?? null,
  );

  /*
    Each tier sees the queues it can act on, not a wall of 403s. Team stays
    super-admin-only via the same map.

    Children are filtered too. Nothing needed that until Community gained
    some, and the three it has happen to share its tiers, so today the filter
    changes no output. It is here because the next group will not be so
    lucky, and a child nobody checks is a 403 with a nav link on it, which is
    the state this map exists to prevent.
  */
  const visibleNavItems = NAV_ITEMS.map((item) => ({
    ...item,
    children: item.children?.filter((child) =>
      canSeeAdminSurface(userProfile, child.href),
    ),
  })).filter(
    (item) =>
      canSeeAdminSurface(userProfile, item.href) &&
      // A group with nothing left in it is an empty toggle.
      (!item.children || item.children.length > 0),
  );
  const navItems = isSuper
    ? [...visibleNavItems, ...SUPER_ADMIN_NAV]
    : visibleNavItems;
  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={clsx(
          "fixed inset-0 bg-black/60 z-40 lg:hidden transition-opacity duration-200",
          isMobileOpen ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={clsx(
          "fixed lg:sticky top-0 left-0 z-50 lg:z-auto",
          "h-screen w-64 shrink-0",
          "bg-[#0b0b0c] text-gray-300",
          "border-r border-white/5",
          "flex flex-col",
          "transition-transform duration-300 ease-out",
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
        aria-label={t("label")}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/5 shrink-0">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 rounded-lg bg-white/5 ring-1 ring-white/10 overflow-hidden flex items-center justify-center">
              <Image
                src="/images/logo.png"
                alt="Vetriconn"
                width={20}
                height={20}
                className="object-contain"
              />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-white">Vetriconn</p>
              <p className="text-[0.6875rem] text-gray-500 font-medium tracking-wide">
                {t("console")}
              </p>
            </div>
          </Link>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
            aria-label={t("close")}
          >
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const hasChildren = !!item.children?.length;
            const isGroupOpen = openGroup === item.label;
            const groupId = `admin-nav-group-${item.label}`;
            // A group is active when any of its routes is. Matching the
            // parent href alone would leave the group unlit on /admin/events.
            const active =
              isActive(item.href) ||
              (item.children?.some((child) => isActive(child.href)) ?? false);

            if (!hasChildren) {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={onCloseMobile}
                  className={clsx(
                    // No `group`: nothing below this link reads a group-* variant.
                    "relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-white shadow-[0_8px_20px_-8px_rgba(229,62,62,0.6)]"
                      : "text-gray-400 hover:text-white hover:bg-white/5",
                  )}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{t(`items.${item.label}`)}</span>
                </Link>
              );
            }

            return (
              <div key={item.label}>
                <button
                  onClick={() =>
                    setOpenGroup(isGroupOpen ? null : item.label)
                  }
                  className={clsx(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    active
                      ? "text-white bg-white/5"
                      : "text-gray-400 hover:text-white hover:bg-white/5",
                  )}
                  aria-expanded={isGroupOpen}
                  aria-controls={groupId}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="flex-1 text-left">
                    {t(`items.${item.label}`)}
                  </span>
                  <HiOutlineChevronDown
                    className={clsx(
                      "w-4 h-4 transition-transform text-gray-500",
                      isGroupOpen && "rotate-180",
                    )}
                  />
                </button>
                {/*
                  `inert` while collapsed. The group closes by height and
                  opacity so that it can animate, which hides it from the eye
                  and from nothing else: its links stayed in the tab order,
                  so a keyboard user on /admin tabbed through three targets
                  they could not see. inert takes them out of the tab order
                  and the accessibility tree and leaves the animation alone,
                  which `hidden` would not.
                */}
                <div
                  id={groupId}
                  inert={!isGroupOpen}
                  className={clsx(
                    "overflow-hidden transition-[max-height,opacity] duration-200 ease-out",
                    isGroupOpen
                      ? "max-h-60 opacity-100 mt-1"
                      : "max-h-0 opacity-0",
                  )}
                >
                  <div className="ml-3 pl-4 border-l border-white/5 space-y-0.5">
                    {item.children!.map((child) => {
                      const childActive = isActive(child.href);
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={onCloseMobile}
                          className={clsx(
                            "block px-3 py-2 rounded-md text-[0.8125rem] transition-colors",
                            childActive
                              ? "text-white bg-white/5"
                              : "text-gray-500 hover:text-white hover:bg-white/5",
                          )}
                        >
                          {t(`items.${child.label}`)}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-white/5 shrink-0">
          <div className="flex items-center gap-2 text-[0.6875rem] text-gray-500">
            <span className="w-1.5 h-1.5 shrink-0 rounded-full bg-emerald-400" />
            {t("status")}
          </div>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
