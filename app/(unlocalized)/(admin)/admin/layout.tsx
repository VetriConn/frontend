"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminSidebar from "@/components/pages/admin/AdminSidebar";
import AdminTopBar from "@/components/pages/admin/AdminTopBar";
import { AdminAccessDenied } from "@/components/pages/admin/AdminTablePanel";
import { useUserProfile } from "@/hooks/useUserProfile";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import AdminPasswordNotice from "@/components/pages/admin/AdminPasswordNotice";
import { canSeeAdminSurface } from "@/lib/admin-permissions";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { userProfile, isLoading, isError } = useUserProfile();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Client-side defense in depth. The backend's `requireAdmin` and
  // `requirePermission` guards are the real boundary; this is just UX so
  // non-admins don't see admin chrome.
  useEffect(() => {
    if (isLoading) return;
    if (isError || !userProfile) {
      router.replace("/signin");
      return;
    }
    if (userProfile.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [isLoading, isError, userProfile, router]);

  if (isLoading || !userProfile || userProfile.role !== "admin") {
    return <DashboardSkeleton />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <AdminSidebar
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <AdminTopBar onOpenMobileMenu={() => setIsMobileNavOpen(true)} />
        <main id="main-content" className="flex-1 px-4 md:px-6 lg:px-8 py-6 md:py-8">
          {/* Above the page, not inside it: the API refuses every admin
              route while this is true, so the explanation has to be visible
              whichever page they happened to land on. */}
          <AdminPasswordNotice
            show={Boolean(userProfile.must_change_password)}
          />
          {/*
            One guard for every screen in the console.

            The sidebar already hides what a tier cannot use, but a URL typed
            or bookmarked walks straight past a sidebar. Each screen used to
            answer that by drawing its whole shell, "New event" and "Run
            scraper now" included, and then admitting it could not load, over
            stat tiles reading 0. Deciding it here, from the same map, means
            the page for a refused route is never mounted: no action buttons,
            no requests the API is going to refuse, and no zeros. The API
            remains the real boundary; this is what the admin sees instead of
            its 403s.
          */}
          {canSeeAdminSurface(userProfile, pathname) ? (
            children
          ) : (
            <AdminAccessDenied />
          )}
        </main>
      </div>
    </div>
  );
}
