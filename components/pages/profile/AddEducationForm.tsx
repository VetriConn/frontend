"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { FormField } from "@/components/ui/FormField";
import { Education } from "@/types/api";

interface AddEducationFormProps {
  initialData?: Education;
  onDataChange: (data: Education) => void;
}

const EMPTY_EDUCATION: Education = {
  institution: "",
  degree: "",
  field_of_study: "",
  start_year: "",
  end_year: "",
};

export const AddEducationForm: React.FC<AddEducationFormProps> = ({
  initialData,
  onDataChange,
}) => {
  const t = useTranslations("App.profile.educationForm");
  const [formData, setFormData] = useState<Education>(
    initialData || EMPTY_EDUCATION,
  );
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});

  const validate = (field: string, value: string): string | undefined => {
    if (field === "institution" && !value.trim())
      return t("institutionRequired");
    if (field === "degree" && !value.trim()) return t("degreeRequired");
    return undefined;
  };

  const handleChange = (field: keyof Education, value: string) => {
    const updated = { ...formData, [field]: value };
    setFormData(updated);

    setErrors((prev) => {
      const next = { ...prev, [field]: validate(field, value) };
      // Cross-field: education runs start → end, so the start year can't be
      // after the end year. Re-checked whenever either year changes, and
      // cleared once the range is valid again.
      if (field === "start_year" || field === "end_year") {
        next.end_year =
          updated.start_year &&
          updated.end_year &&
          Number(updated.start_year) > Number(updated.end_year)
            ? t("endBeforeStart")
            : undefined;
      }
      return next;
    });

    onDataChange(updated);
  };

  // Generate year options from 1960 to current year
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: currentYear - 1960 + 1 }, (_, i) => {
    const year = (currentYear - i).toString();
    return { value: year, label: year };
  });

  return (
    <div className="space-y-4 md:space-y-6">
      <FormField
        label={t("institution")}
        name="institution"
        placeholder={t("institutionPlaceholder")}
        value={formData.institution}
        onChange={(v) => handleChange("institution", v)}
        error={errors.institution}
        required
      />

      <FormField
        label={t("degree")}
        name="degree"
        placeholder={t("degreePlaceholder")}
        value={formData.degree}
        onChange={(v) => handleChange("degree", v)}
        error={errors.degree}
        required
      />

      <FormField
        label={t("field")}
        name="field_of_study"
        placeholder={t("fieldPlaceholder")}
        value={formData.field_of_study}
        onChange={(v) => handleChange("field_of_study", v)}
        optional
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <FormField
          label={t("startYear")}
          name="start_year"
          type="select"
          placeholder={t("yearPlaceholder")}
          value={formData.start_year || ""}
          onChange={(v) => handleChange("start_year", v)}
          options={yearOptions}
          optional
        />

        <FormField
          label={t("endYear")}
          name="end_year"
          type="select"
          placeholder={t("yearPlaceholder")}
          value={formData.end_year || ""}
          onChange={(v) => handleChange("end_year", v)}
          options={yearOptions}
          error={errors.end_year}
          optional
        />
      </div>
    </div>
  );
};
