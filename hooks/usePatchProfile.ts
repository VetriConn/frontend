import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { patchUserProfile } from "@/lib/api";
import type { ProfileUpdate } from "@/lib/api/profile";
import { useToaster } from "@/components/ui/Toaster";
import type { UserProfileResponse } from "@/types/api";

/** Which of the App.profile.toasts pairs (key and key + "Body") to show. */
function getProfileUpdateToastKey(data: ProfileUpdate) {
  const keys = Object.keys(data);

  const matchesExactly = (...expectedKeys: string[]) =>
    keys.length === expectedKeys.length &&
    expectedKeys.every((key) => keys.includes(key));

  if (matchesExactly("skills")) return "skillsUpdated";
  if (matchesExactly("work_experience")) return "experienceUpdated";
  if (matchesExactly("education")) return "educationUpdated";

  if (
    matchesExactly("full_name", "bio") ||
    matchesExactly("full_name") ||
    matchesExactly("bio")
  ) {
    return "publicProfileUpdated";
  }

  if (keys.every((key) => ["phone_number", "city", "country"].includes(key))) {
    return "contactUpdated";
  }

  if (
    keys.every((key) =>
      ["job_title", "industry", "years_of_experience"].includes(key),
    )
  ) {
    return "professionalUpdated";
  }

  return "profileUpdated";
}

interface UsePatchProfileReturn {
  patchProfile: (data: ProfileUpdate) => Promise<UserProfileResponse>;
  isLoading: boolean;
  error: string | null;
}

export function usePatchProfile(
  onSuccess?: (data: UserProfileResponse) => void,
): UsePatchProfileReturn {
  const t = useTranslations("App.profile.toasts");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToaster();
  const router = useRouter();

  const patchProfile = async (
    data: ProfileUpdate,
  ): Promise<UserProfileResponse> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await patchUserProfile(data);
      const toastKey = getProfileUpdateToastKey(data);

      // Show success toast
      showToast({
        type: "success",
        title: t(toastKey),
        description: t(`${toastKey}Body`),
      });

      // Call onSuccess callback if provided
      if (onSuccess) {
        onSuccess(response);
      }

      setIsLoading(false);
      return response;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : t("updateError");
      setError(errorMessage);

      // Handle session expiration (401)
      if (
        errorMessage.includes("401") ||
        errorMessage.includes("Unauthorized")
      ) {
        showToast({
          type: "error",
          title: t("sessionExpired"),
          description: t("sessionExpiredBody"),
        });
        router.push("/signin");
      }

      // Show error toast
      showToast({
        type: "error",
        title: t("updateFailed"),
        description: errorMessage,
      });

      setIsLoading(false);
      throw err instanceof Error ? err : new Error(errorMessage);
    }
  };

  return {
    patchProfile,
    isLoading,
    error,
  };
}
