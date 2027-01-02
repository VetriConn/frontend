import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { ALL_SKILLS, type SkillName } from "@/lib/skills-data";

const LISTED: ReadonlySet<string> = new Set(ALL_SKILLS);
const isListed = (skill: string): skill is SkillName => LISTED.has(skill);

/** A stored skill as the reader sees it. A custom skill is shown as typed. */
export function useSkillLabel(): (skill: string) => string {
  const t = useTranslations("App.profile.skillNames");
  return useCallback(
    (skill: string) => (isListed(skill) ? t(skill) : skill),
    [t],
  );
}
