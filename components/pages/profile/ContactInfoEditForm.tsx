"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { FormField } from "@/components/ui/FormField";
import { PhoneField, validatePhone } from "@/components/ui/PhoneField.lazy";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { CountrySelect } from "@/components/ui/CountrySelect";
import {
  regionsFor,
  hasRegions,
  regionLabelKeyFor,
  localizedRegionName,
} from "@/lib/regions";

export interface ContactInfoFormData {
  phone_number: string;
  city: string;
  /** ISO 3166-2 subdivision code where we enumerate them, else free text. */
  state_province: string;
  country: string;
}

/**
 * The imperative seam this form hangs off its own container node, so a parent
 * (and the test) can validate it and read it back without a ref being threaded
 * through. Declared rather than cast through `any`: the shape is what the
 * caller relies on, so it should be the thing that breaks when it changes.
 */
interface ContactInfoFormHandle extends HTMLElement {
  validate?: () => boolean;
  getData?: () => ContactInfoFormData;
}

interface ContactInfoEditFormProps {
  initialData: ContactInfoFormData;
  onDataChange?: (data: ContactInfoFormData) => void;
}

/**
 * ContactInfoEditForm - Form for editing contact information
 * 
 * Features:
 * - Phone number input field with validation
 * - City input field (required)
 * - Country input field (required)
 * - Does NOT include email input field (email is immutable)
 * - Real-time validation
 * 
 * Requirements: 4.2, 4.3, 4.4, 4.5
 */
export const ContactInfoEditForm: React.FC<ContactInfoEditFormProps> = ({
  initialData,
  onDataChange,
}) => {
  const t = useTranslations("App.profile.contactForm");
  const tProvinces = useTranslations("Provinces");
  const tSignup = useTranslations("Signup");
  const regionLabel = (country: string) => tSignup(regionLabelKeyFor(country));
  const regionRequired = (country: string) =>
    t("regionRequired", { region: regionLabelKeyFor(country) });
  const [formData, setFormData] = useState<ContactInfoFormData>(initialData);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactInfoFormData, string>>>({});

  /**
   * Has the reader finished with the phone field at least once?
   *
   * A phone number is invalid for almost all of the time it takes to type
   * one, so checking it on every keystroke marked the field red from the
   * first digit and only cleared at the last. Worse, prefill can seed the
   * field with a bare calling code like "+234", which meant the form opened
   * already showing an error against something the reader had not touched.
   *
   * The red itself was correct: this is genuinely not a usable number. It
   * was the timing that was wrong. So the check waits for blur, and only
   * then follows every keystroke, which is what lets the error clear the
   * moment the number becomes valid instead of making the reader leave the
   * field again to find out.
   *
   * Phone only. City and country are checked on change and stay that way:
   * their rule is "not empty", which is satisfied by the first character, so
   * it never accuses anybody of a mistake they are halfway through fixing.
   */
  const [phoneTouched, setPhoneTouched] = useState(false);

  // Phone number validation — delegates to libphonenumber metadata so that
  // a number is checked against its country's real numbering plan rather
  // than a digit-count heuristic.
  const validatePhoneNumber = (phone: string): string | undefined =>
    validatePhone(phone, { required: true });

  /** Check the number now that the reader has moved on from it. */
  const handlePhoneBlur = () => {
    setPhoneTouched(true);
    setErrors((prev) => ({
      ...prev,
      phone_number: validatePhoneNumber(formData.phone_number),
    }));
  };

  // Required field validation
  const validateRequired = (value: string, message: string): string | undefined => {
    if (!value || value.trim() === "") {
      return message;
    }
    return undefined;
  };

  // Handle field change with validation
  const handleFieldChange = (field: keyof ContactInfoFormData, value: string) => {
    const updatedData = { ...formData, [field]: value };

    // Subdivision codes are only meaningful within their country, so changing
    // the country clears the region rather than leaving "ON" under Australia.
    if (field === "country" && value !== formData.country) {
      updatedData.state_province = "";
    }

    setFormData(updatedData);

    // Validate the field
    let error: string | undefined;
    if (field === "phone_number") {
      // Silent until blur, then live, so a correction clears the error as
      // soon as it is a correction.
      error = phoneTouched ? validatePhoneNumber(value) : undefined;
    } else if (field === "city") {
      // City tracks the region: required only where the region is (CA/US), so
      // a country with an optional province/state doesn't demand a city.
      error = hasRegions(updatedData.country)
        ? validateRequired(value, t("cityRequired"))
        : undefined;
    } else if (field === "country") {
      error = validateRequired(value, t("countryRequired"));
    } else if (field === "state_province" && hasRegions(updatedData.country)) {
      error = validateRequired(value, regionRequired(updatedData.country));
    }

    // Update errors
    setErrors((prev) => ({
      ...prev,
      [field]: error,
    }));

    // Notify parent of data change
    if (onDataChange) {
      onDataChange(updatedData);
    }
  };

  // Validate all fields
  const validateAll = (): boolean => {
    const newErrors: Partial<Record<keyof ContactInfoFormData, string>> = {};

    // Submitting counts as finishing with the field, so the error shows even
    // if the reader never focused it. Without this a prefilled bad number
    // could block a save with nothing on screen explaining why.
    setPhoneTouched(true);
    const phoneError = validatePhoneNumber(formData.phone_number);
    if (phoneError) newErrors.phone_number = phoneError;

    const countryError = validateRequired(formData.country, t("countryRequired"));
    if (countryError) newErrors.country = countryError;

    // Province/state and city are required together, and only where the region
    // list is authoritative (CA/US). Elsewhere both are optional — a country
    // with a free-text region shouldn't demand a city either.
    if (hasRegions(formData.country)) {
      const regionError = validateRequired(
        formData.state_province,
        regionRequired(formData.country),
      );
      if (regionError) newErrors.state_province = regionError;

      const cityError = validateRequired(formData.city, t("cityRequired"));
      if (cityError) newErrors.city = cityError;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Expose validation method to parent via ref or callback
  React.useEffect(() => {
    // Store validation function on the form element for parent access
    const formElement = document.getElementById(
      "contact-info-form",
    ) as ContactInfoFormHandle | null;
    if (formElement) {
      formElement.validate = validateAll;
      formElement.getData = () => formData;
    }
  }, [formData]);

  return (
    <div id="contact-info-form" className="space-y-4 md:space-y-6">
      <PhoneField
        label={t("phone")}
        name="phone_number"
        value={formData.phone_number}
        onChange={(value) => handleFieldChange("phone_number", value)}
        onBlur={handlePhoneBlur}
        error={errors.phone_number}
        required
        helperText={t("phoneHelper")}
      />

      {/* Location, narrowing down: country → state/province → city. */}
      <CountrySelect
        label={t("country")}
        value={formData.country}
        onChange={(value) => handleFieldChange("country", value)}
        error={errors.country}
        required
      />

      {/* A dropdown where the subdivisions are known, free text otherwise —
          "province or state" does not mean the same thing everywhere. */}
      {hasRegions(formData.country) ? (
        <CustomDropdown
          label={regionLabel(formData.country)}
          name="state_province"
          placeholder={t("regionSelect", {
            region: regionLabelKeyFor(formData.country),
          })}
          value={formData.state_province}
          onChange={(value) => handleFieldChange("state_province", value)}
          options={regionsFor(formData.country).map((region) => ({
            value: region.code,
            label: localizedRegionName(
              tProvinces,
              formData.country,
              region.code,
            ),
          }))}
          error={errors.state_province}
          required
        />
      ) : (
        <FormField
          label={regionLabel(formData.country)}
          name="state_province"
          type="text"
          placeholder={t("optional")}
          value={formData.state_province}
          onChange={(value) => handleFieldChange("state_province", value)}
          error={errors.state_province}
        />
      )}

      <FormField
        label={t("city")}
        name="city"
        type="text"
        placeholder={t("cityPlaceholder")}
        value={formData.city}
        onChange={(value) => handleFieldChange("city", value)}
        error={errors.city}
        required={hasRegions(formData.country)}
      />

      {/* Note: Email field is intentionally NOT included as it is immutable */}
    </div>
  );
};
