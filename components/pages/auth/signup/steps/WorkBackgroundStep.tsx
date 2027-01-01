"use client";

import { useTranslations } from "next-intl";

import { StepProps } from "@/types/signup";
import { FormField } from "@/components/ui/FormField";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import {
  localizedExperienceLevels,
  localizedIndustryOptions,
} from "@/lib/profile-options";
import { WizardNav } from "../WizardNav";
import { StepHeader } from "../StepHeader";

/**
 * Step 4: Work Background (Optional)
 * Collects user work experience details

 */
export const WorkBackgroundStep = ({
  formData,
  errors,
  onFieldChange,
  onNext,
  onBack,
  onSkip,
  currentStep,
  totalSteps,
}: StepProps) => {
  const t = useTranslations("Signup");
  return (
    <div className="w-full max-w-lg mx-auto">
      <StepHeader
        title={t("step3Title")}
        subtitle={t("step3Subtitle")}
        currentStep={currentStep}
        totalSteps={totalSteps}
      />

      {/* Form Fields */}
      <div className="space-y-2">
        <FormField
          label={t("jobTitle")}
          name="job_title"
          type="text"
          placeholder={t("jobTitlePlaceholder")}
          value={formData.job_title}
          onChange={(value) => onFieldChange("job_title", value)}
          error={errors.job_title}
        />

        <CustomDropdown
          label={t("industry")}
          name="industry"
          placeholder={t("industryPlaceholder")}
          helperText={t("industryHelper")}
          value={formData.industry}
          onChange={(value) => onFieldChange("industry", value)}
          // The stored values are the shared list and are untouched; only
          // the names are translated, and they come from the catalogue.
          options={localizedIndustryOptions(t)}
          error={errors.industry}
        />

        <CustomDropdown
          label={t("yearsOfExperience")}
          name="years_of_experience"
          placeholder={t("yearsOfExperiencePlaceholder")}
          value={formData.years_of_experience}
          onChange={(value) => onFieldChange("years_of_experience", value)}
          options={localizedExperienceLevels(t)}
          error={errors.years_of_experience}
        />
      </div>

      <WizardNav onBack={onBack} onNext={onNext} onSkip={onSkip} />
    </div>
  );
};
