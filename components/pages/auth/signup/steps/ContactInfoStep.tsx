"use client";

import { StepProps } from "@/types/signup";
import { FormField } from "@/components/ui/FormField";
import { PhoneField } from "@/components/ui/PhoneField.lazy";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { CountrySelect } from "@/components/ui/CountrySelect";
import { useLocale, useTranslations } from "next-intl";
import {
  hasRegions,
  localizedRegionOptions,
  regionLabelKeyFor,
} from "@/lib/regions";
import { WizardNav } from "../WizardNav";
import { StepHeader } from "../StepHeader";

/**
 * Step 3: Contact Information
 * Collects user contact details (phone, city, country)
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10
 */
export const ContactInfoStep = ({
  formData,
  errors,
  onFieldChange,
  onNext,
  onBack,
  currentStep,
  totalSteps,
}: StepProps) => {
  const t = useTranslations("Signup");
  /*
    The region NAMES, as opposed to the word for the field itself below. Only
    the Canadian ones are translated; a US state keeps its English name, which
    localizedRegionOptions falls back to, so switching the country here cannot
    leave the dropdown empty.
  */
  const tProvince = useTranslations("Provinces");
  const locale = useLocale();
  /*
    The label depends on the selected country ("Province" in Canada, "State"
    in the US, "Province or State" elsewhere). lib/regions decides which of
    the three applies and returns the catalogue key, so this and the
    dashboard's English-only form kit cannot drift apart on that mapping.
  */
  const regionLabel = t(regionLabelKeyFor(formData.country));
  // Step is now optional, so Continue is always enabled

  return (
    <div className="w-full max-w-lg mx-auto">
      <StepHeader
        title={t("step2Title")}
        subtitle={t("step2Subtitle")}
        currentStep={currentStep}
        totalSteps={totalSteps}
      />

      {/* Form Fields */}
      <div className="space-y-1">
        <PhoneField
          label={t("phoneNumber")}
          name="phone_number"
          helperText={t("phoneHelper")}
          value={formData.phone_number}
          onChange={(value) => onFieldChange("phone_number", value)}
          error={errors.phone_number}
          optional
        />

        {/* Location, narrowing down: country → state/province → city. */}
        <CountrySelect
          value={formData.country}
          onChange={(value) => {
            onFieldChange("country", value);
            // Subdivision codes only mean something inside their country.
            if (value !== formData.country) onFieldChange("state_province", "");
          }}
          error={errors.country}
        />

        {hasRegions(formData.country) ? (
          <CustomDropdown
            label={regionLabel}
            name="state_province"
            placeholder={t("regionPlaceholder", {
              region: regionLabel.toLocaleLowerCase(),
            })}
            value={formData.state_province}
            onChange={(value) => onFieldChange("state_province", value)}
            options={localizedRegionOptions(
              formData.country,
              tProvince,
              locale,
            )}
            error={errors.state_province}
          />
        ) : (
          formData.country && (
            <FormField
              label={regionLabel}
              name="state_province"
              type="text"
              placeholder={t("regionOptional")}
              value={formData.state_province}
              onChange={(value) => onFieldChange("state_province", value)}
              error={errors.state_province}
            />
          )
        )}

        <FormField
          label={t("city")}
          name="city"
          type="text"
          placeholder={t("cityPlaceholder")}
          value={formData.city}
          onChange={(value) => onFieldChange("city", value)}
          error={errors.city}
        />
      </div>

      <WizardNav onBack={onBack} onNext={onNext} onSkip={onNext} />
    </div>
  );
};
