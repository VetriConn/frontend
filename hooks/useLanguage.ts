"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useUserProfile } from "@/hooks/useUserProfile";
import { patchUserProfile } from "@/lib/api/profile";
import { setLocaleCookie } from "@/lib/locale-cookie";
import type { Locale } from "@/i18n/routing";

/**
 * The language in force, and how to change it.
 *
 * A choice is kept in two places: the cookie, which the server reads to
 * render a page, and the account, which carries it to other devices. The
 * cookie is written first and the page redrawn from it, so a failed save
 * costs the other devices and never the click. The promise rejects when the
 * save failed, for a screen that wants to say so.
 */
export function useLanguage() {
  const locale = useLocale();
  const router = useRouter();
  const { userProfile, mutateProfile } = useUserProfile();
  const signedIn = userProfile !== null;

  /** Save to the account alone, for the public pages, whose links switch. */
  const saveToAccount = useCallback(
    async (next: Locale) => {
      if (!signedIn) return;
      await patchUserProfile({ locale: next });
      await mutateProfile();
    },
    [signedIn, mutateProfile],
  );

  const setLanguage = useCallback(
    async (next: Locale) => {
      setLocaleCookie(next);
      router.refresh();
      await saveToAccount(next);
    },
    [router, saveToAccount],
  );

  return { locale, setLanguage, saveToAccount };
}
