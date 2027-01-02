"use client";

import { useTranslations } from "next-intl";
import { SelectField, LocationFields } from "@/components/ui/formKit";
import {
  StepHeading,
  JobTitleField,
  PayFields,
  JobBriefField,
  ResponsibilitiesField,
  useJobOptions,
  type StepProps,
} from "./stepKit";

export function StepEssentials({ formData, errors, onChange }: StepProps) {
  const t = useTranslations("App.postings.essentials");
  const tFields = useTranslations("App.postings.fields");
  const options = useJobOptions();
  return (
    <div>
      <StepHeading title={t("heading")}>{t("intro")}</StepHeading>

      <div className="space-y-5">
        {/* Title */}
        <JobTitleField
          value={formData.job_title}
          error={errors.job_title}
          onChange={onChange}
        />

        {/* Category & Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <SelectField
            id="job_category"
            label={tFields("category")}
            value={formData.job_category}
            onChange={(v) => onChange("job_category", v)}
            options={options.categories}
            placeholder={tFields("categoryPlaceholder")}
            required
            error={errors.job_category}
          />
          <SelectField
            id="job_type"
            label={tFields("jobType")}
            value={formData.job_type}
            onChange={(v) => onChange("job_type", v)}
            options={options.jobTypes}
            placeholder={tFields("jobTypePlaceholder")}
          />
        </div>

        {/* Work Arrangement */}
        <SelectField
          id="work_arrangement"
          label={tFields("workArrangement")}
          value={formData.work_arrangement}
          onChange={(v) => onChange("work_arrangement", v)}
          options={options.workArrangements}
          placeholder={tFields("workArrangementPlaceholder")}
        />

        {/* Country → Province/State → City */}
        <LocationFields
          country={formData.country}
          stateProvince={formData.state_province}
          city={formData.city}
          onChange={onChange}
          cityRequired
          cityError={errors.city}
        />

        {/* Pay: the same block the full builder uses, so quick post states a
            payment type too and an unpaid role can be posted from here. */}
        <PayFields
          formData={formData}
          errors={errors}
          onChange={onChange}
          minLabel={tFields("salaryMin")}
          maxLabel={tFields("salaryMax")}
          markRequired
        />

        {/* Brief */}
        <div>
          <JobBriefField
            value={formData.description}
            onChange={onChange}
            error={errors.description}
          />
        </div>

        {/* Responsibilities */}
        <div>
          <ResponsibilitiesField
            value={formData.responsibilities}
            onChange={onChange}
            error={errors.responsibilities}
          />
        </div>
      </div>
    </div>
  );
}
