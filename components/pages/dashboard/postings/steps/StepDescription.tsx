"use client";

import { useTranslations } from "next-intl";
import { FieldLabel, HelperText } from "@/components/ui/formKit";
import {
  StepHeading,
  JobBriefField,
  ResponsibilitiesField,
  BulletTextarea,
  type StepProps,
} from "./stepKit";

export function StepDescription({ formData, errors, onChange }: StepProps) {
  const t = useTranslations("App.postings.description");
  return (
    <div>
      <StepHeading title={t("heading")}>{t("intro")}</StepHeading>

      <JobBriefField
        value={formData.description}
        onChange={onChange}
        error={errors.description}
      />

      {/* What You'll Do — the section whose data used to get buried. */}
      <div className="mt-6">
        <ResponsibilitiesField
          value={formData.responsibilities}
          onChange={onChange}
          error={errors.responsibilities}
        />
      </div>

      {/* What We're Looking For — optional requirement bullets. */}
      <div className="mt-6">
        <FieldLabel htmlFor="requirements">{t("requirements")}</FieldLabel>
        <HelperText>{t("requirementsHelper")}</HelperText>
        <BulletTextarea
          id="requirements"
          value={formData.requirements}
          onChange={(v) => onChange("requirements", v)}
          rows={4}
          placeholder={t("requirementsPlaceholder")}
        />
      </div>
    </div>
  );
}
