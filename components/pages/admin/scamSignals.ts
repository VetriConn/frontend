import type { useTranslations } from "next-intl";
import type { Messages } from "@/messages/en";

type ScamSignal = keyof Messages["Admin"]["moderation"]["scamSignal"];

const SIGNALS: Record<ScamSignal, true> = {
  upfront_payment_request: true,
  off_platform_contact: true,
  unrealistic_pay_claim: true,
  unrealistic_salary_value: true,
  pii_harvesting_request: true,
};

const isScamSignal = (flag: string): flag is ScamSignal =>
  Object.hasOwn(SIGNALS, flag);

/** The detector's code (backend utils/scamDetection) as a person reads it. */
export const scamSignalLabel = (
  t: ReturnType<typeof useTranslations<"Admin.moderation.scamSignal">>,
  flag: string,
  unknown: string = flag.replace(/_/g, " "),
): string => (isScamSignal(flag) ? t(flag) : unknown);
