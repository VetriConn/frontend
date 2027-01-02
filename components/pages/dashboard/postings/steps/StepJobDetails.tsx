"use client";

import { useTranslations } from "next-intl";
import { SelectField } from "@/components/ui/formKit";
import {
  StepHeading,
  JobTitleField,
  useJobOptions,
  type StepProps,
} from "./stepKit";

// ─── Step Components ─────────────────────────────────────────────────────────
export function StepJobDetails({ formData, errors, onChange }: StepProps) {
  const t = useTranslations("App.postings.jobDetails");
  const tFields = useTranslations("App.postings.fields");
  const options = useJobOptions();
  return (
    <div>
      <StepHeading title={t("heading")}>{t("intro")}</StepHeading>

      <div className="space-y-5">
        {/* Job Title */}
        <JobTitleField
          value={formData.job_title}
          error={errors.job_title}
          onChange={onChange}
          helperText={tFields("jobTitleHelper")}
        />

        {/* Job Category */}
        <SelectField
          id="job_category"
          label={tFields("jobCategory")}
          value={formData.job_category}
          onChange={(v) => onChange("job_category", v)}
          options={options.categories}
          placeholder={tFields("categoryPlaceholder")}
          required
          error={errors.job_category}
        />

        {/* Job Type & Employment Type — side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <SelectField
            id="job_type"
            label={tFields("jobType")}
            value={formData.job_type}
            onChange={(v) => onChange("job_type", v)}
            options={options.jobTypes}
            placeholder={tFields("jobTypePlaceholder")}
          />
          <SelectField
            id="work_arrangement"
            label={tFields("workArrangement")}
            value={formData.work_arrangement}
            onChange={(v) => onChange("work_arrangement", v)}
            options={options.workArrangements}
            placeholder={tFields("workArrangementPlaceholder")}
          />
        </div>
      </div>
    </div>
  );
}
