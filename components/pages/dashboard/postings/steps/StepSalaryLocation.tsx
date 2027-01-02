"use client";

import { useTranslations } from "next-intl";
import {
  FieldLabel,
  HelperText,
  SelectField,
  ChipGroup,
  LocationFields,
  inputClasses,
} from "@/components/ui/formKit";
import {
  StepHeading,
  PayFields,
  useJobOptions,
  type StepProps,
} from "./stepKit";
import type { JobFormData } from "../jobForm";

/**
 * A date field with a way back out of it.
 *
 * `<input type="date">` is inconsistent about letting go of a value: Chrome
 * offers a clear button, Safari offers nothing at all, and neither is
 * discoverable. Since these two dates are the ones an employer most often
 * needs to withdraw — a deadline that has moved, a start date that is now
 * "whenever we find the right person" — the control is spelled out rather
 * than left to the browser.
 */
function ClearableDate({
  id,
  label,
  clearTarget,
  value,
  onChange,
}: {
  id: "application_deadline" | "start_date";
  label: string;
  /** What the button's hidden text names: "application deadline". */
  clearTarget: string;
  value: string;
  onChange: (field: keyof JobFormData, value: string) => void;
}) {
  const t = useTranslations("App.postings.salaryLocation");
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {value && (
          <button
            type="button"
            onClick={() => onChange(id, "")}
            className="text-sm text-gray-600 underline underline-offset-2 hover:text-primary mb-1.5 md:mb-2"
          >
            {t("clear")}
            <span className="sr-only"> {clearTarget}</span>
          </button>
        )}
      </div>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(id, e.target.value)}
        className={inputClasses}
      />
    </div>
  );
}

export function StepSalaryLocation({
  formData,
  errors,
  onChange,
  onToggle,
}: StepProps & {
  onToggle: (field: "languages" | "benefits", value: string) => void;
}) {
  const t = useTranslations("App.postings.salaryLocation");
  const tFields = useTranslations("App.postings.fields");
  const options = useJobOptions();
  return (
    <div>
      <StepHeading title={t("heading")}>{t("intro")}</StepHeading>

      <div className="space-y-4 md:space-y-6">
        {/* Payment type, currency, then the salary bounds it governs */}
        <PayFields
          formData={formData}
          errors={errors}
          onChange={onChange}
          minLabel={tFields("minimum")}
          maxLabel={tFields("maximum")}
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

        {/* Work Schedule */}
        <SelectField
          id="work_schedule"
          label={t("workSchedule")}
          value={formData.work_schedule}
          onChange={(v) => onChange("work_schedule", v)}
          options={options.workSchedules}
          placeholder={t("workSchedulePlaceholder")}
        />

        {/* Benefits */}
        <div>
          <FieldLabel>{t("benefits")}</FieldLabel>
          <HelperText>{t("benefitsHelper")}</HelperText>
          <div className="mt-2">
            <ChipGroup
              options={options.benefits}
              selected={formData.benefits}
              onToggle={(v) => onToggle("benefits", v)}
              ariaLabel={t("benefitsAriaLabel")}
            />
          </div>
        </div>

        {/* Openings / Deadline / Start date */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <div>
            <FieldLabel htmlFor="openings">{t("openings")}</FieldLabel>
            <input
              id="openings"
              type="number"
              min="1"
              value={formData.openings}
              onChange={(e) => onChange("openings", e.target.value)}
              placeholder="1"
              className={inputClasses}
            />
          </div>
          <ClearableDate
            id="application_deadline"
            label={t("deadline")}
            clearTarget={t("clearDeadline")}
            value={formData.application_deadline}
            onChange={onChange}
          />
          <ClearableDate
            id="start_date"
            label={t("startDate")}
            clearTarget={t("clearStartDate")}
            value={formData.start_date}
            onChange={onChange}
          />
        </div>
      </div>
    </div>
  );
}
