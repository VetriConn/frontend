"use client";

import { useTranslations } from "next-intl";
import { SkillsInput } from "@/components/ui/SkillsInput";
import {
  FieldLabel,
  HelperText,
  SelectField,
  ChipGroup,
  ToggleRow,
  inputClasses,
} from "@/components/ui/formKit";
import {
  splitSkills,
  type JobFormData,
} from "../jobForm";
import { getSkillSuggestions } from "@/lib/api";
import { StepHeading, useJobOptions, type StepProps } from "./stepKit";

export function StepRequirements({
  formData,
  onChange,
  onSet,
  onToggle,
}: StepProps & {
  onSet: <K extends keyof JobFormData>(field: K, value: JobFormData[K]) => void;
  onToggle: (field: "languages" | "benefits", value: string) => void;
}) {
  const t = useTranslations("App.postings.requirements");
  const options = useJobOptions();
  return (
    <div>
      <StepHeading title={t("heading")}>{t("intro")}</StepHeading>

      <div className="space-y-5">
        {/* Experience Level */}
        <SelectField
          id="experience_level"
          label={t("experienceLevel")}
          value={formData.experience_level}
          onChange={(v) => onChange("experience_level", v)}
          options={options.experienceLevels}
          placeholder={t("experienceLevelPlaceholder")}
        />

        {/* Required Skills */}
        <SkillsInput
          id="skills"
          label={t("skills")}
          helperText={t("skillsHelper")}
          value={splitSkills(formData.skills)}
          onChange={(skills) => onChange("skills", skills.join(", "))}
          fetchSuggestions={getSkillSuggestions}
        />

        {/* Physical or Time Demands */}
        <SelectField
          id="physical_demands"
          label={t("physicalDemands")}
          value={formData.physical_demands}
          onChange={(v) => onChange("physical_demands", v)}
          options={options.physicalDemands}
          placeholder={t("physicalDemandsPlaceholder")}
        />

        {/* Minimum education & security clearance — side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <SelectField
            id="min_qualification"
            label={t("education")}
            value={formData.min_qualification}
            onChange={(v) => onChange("min_qualification", v)}
            options={options.minQualifications}
            placeholder={t("educationPlaceholder")}
          />
          <SelectField
            id="security_clearance"
            label={t("clearance")}
            value={formData.security_clearance}
            onChange={(v) => onChange("security_clearance", v)}
            options={options.securityClearances}
            placeholder={t("clearancePlaceholder")}
            helperText={t("clearanceHelper")}
          />
        </div>

        {/* Languages */}
        <div>
          <FieldLabel>{t("languages")}</FieldLabel>
          <HelperText>{t("languagesHelper")}</HelperText>
          <div className="mt-2">
            <ChipGroup
              options={options.languages}
              selected={formData.languages}
              onToggle={(v) => onToggle("languages", v)}
              ariaLabel={t("languagesAriaLabel")}
            />
          </div>
        </div>

        {/* Certifications */}
        <div>
          <FieldLabel htmlFor="certifications">
            {t("certifications")}
          </FieldLabel>
          <input
            id="certifications"
            type="text"
            value={formData.certifications}
            onChange={(e) => onChange("certifications", e.target.value)}
            placeholder={t("certificationsPlaceholder")}
            className={inputClasses}
          />
          <HelperText>{t("certificationsHelper")}</HelperText>
        </div>

        {/* Practical requirements */}
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium text-gray-700">
            {t("practical")}
          </legend>
          <ToggleRow
            id="requires_drivers_license"
            checked={formData.requires_drivers_license}
            onChange={(v) => onSet("requires_drivers_license", v)}
            label={t("driversLicence")}
          />
          <ToggleRow
            id="visa_sponsorship"
            checked={formData.visa_sponsorship}
            onChange={(v) => onSet("visa_sponsorship", v)}
            label={t("visa")}
            description={t("visaDescription")}
          />
        </fieldset>

        {/* Inclusion & mission — the fields that make Vetriconn matching work */}
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium text-gray-700">
            {t("inclusion")}
          </legend>
          <ToggleRow
            id="veteran_friendly"
            checked={formData.veteran_friendly}
            onChange={(v) => onSet("veteran_friendly", v)}
            label={t("veteranFriendly")}
            description={t("veteranFriendlyDescription")}
          />
          <ToggleRow
            id="open_to_returners"
            checked={formData.open_to_returners}
            onChange={(v) => onSet("open_to_returners", v)}
            label={t("returners")}
            description={t("returnersDescription")}
          />
          <ToggleRow
            id="accommodations_offered"
            checked={formData.accommodations_offered}
            onChange={(v) => onSet("accommodations_offered", v)}
            label={t("accommodations")}
          />
          <ToggleRow
            id="physically_accessible"
            checked={formData.physically_accessible}
            onChange={(v) => onSet("physically_accessible", v)}
            label={t("accessible")}
          />
        </fieldset>
      </div>
    </div>
  );
}
