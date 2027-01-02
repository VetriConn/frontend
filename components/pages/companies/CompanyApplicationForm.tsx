"use client";

import { useState } from "react";
import {
  localizedCompanyIndustryOptions,
  localizedCompanySizeOptions,
} from "@/lib/company-fields";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HiOutlineBuildingOffice2 } from "react-icons/hi2";
import { applyForCompany, type ApplyForCompanyInput } from "@/lib/api";
import { useMyCompanies } from "@/hooks/useCompanies";
import { useToaster } from "@/components/ui/Toaster";
import { FormField } from "@/components/ui/FormField";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { CountrySelect } from "@/components/ui/CountrySelect";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

/**
 * Apply for a Company Page.
 *
 * Only `name` is required; everything else can be filled in later from the
 * company's profile editor. The application lands as `pending` and an admin
 * reviews it, so this deliberately sets that expectation before submitting.
 */

type FormState = Required<
  Omit<ApplyForCompanyInput, "name" | "authorized_rep_verified">
> & { name: string };

const EMPTY: FormState = {
  name: "",
  industry: "",
  city: "",
  state_province: "",
  country: "",
  phone_number: "",
  email: "",
  website: "",
  size: "",
  about_company: "",
  tagline: "",
  rc_number: "",
  registration_authority: "",
};

const CompanyApplicationForm = () => {
  const t = useTranslations("App.companies.apply");
  const tFields = useTranslations("App.companies.fields");
  const tErrors = useTranslations("App.companies.errors");
  const tVocabulary = useTranslations("App.companies.vocabulary");
  const router = useRouter();
  const { showToast } = useToaster();
  const { mutate } = useMyCompanies();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [authorizedRep, setAuthorizedRep] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const setField = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};

    if (!form.name.trim()) next.name = tErrors("nameRequired");

    // Mirror the server's rules so a round-trip isn't needed to learn these.
    if (
      form.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
    ) {
      next.email = tErrors("email");
    }
    if (form.website && !/^https?:\/\/.+\..+/.test(form.website)) {
      next.website = tErrors("website");
    }
    if (form.about_company.length > 2000) {
      next.about_company = tErrors("aboutTooLong");
    }
    if (!authorizedRep) {
      next.authorized = tErrors("authorized");
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      // Send only what was filled in — the server treats blanks as absent.
      const optional = Object.fromEntries(
        Object.entries(form).filter(
          ([key, value]) => key !== "name" && value.trim() !== "",
        ),
      );
      const payload: ApplyForCompanyInput = {
        ...optional,
        name: form.name.trim(),
        authorized_rep_verified: true,
      };

      await applyForCompany(payload);
      await mutate();

      showToast({
        type: "success",
        title: t("submittedTitle"),
        description: t("submittedDescription"),
      });
      router.push("/dashboard/companies");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : t("submitFailed"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-6 py-8">
      <Link
        href="/dashboard/companies"
        className="text-sm text-gray-500 hover:text-gray-700 no-underline mb-6 inline-block"
      >
        {t("back")}
      </Link>

      <div className="flex items-start gap-3 mb-2">
        <HiOutlineBuildingOffice2 className="w-7 h-7 text-primary shrink-0 mt-0.5" />
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          {t("heading")}
        </h1>
      </div>
      <p className="text-sm text-gray-500 mb-8">
        {t("intro")}
      </p>

      <form
        onSubmit={handleSubmit}
        className={`${PANEL_SURFACE} p-6 md:p-8`}
        noValidate
      >
        <FormField
          label={tFields("companyName")}
          name="name"
          value={form.name}
          onChange={(value) => setField("name", value)}
          error={errors.name}
          placeholder={t("namePlaceholder")}
          required
        />

        <FormField
          label={t("tagline")}
          name="tagline"
          value={form.tagline}
          onChange={(value) => setField("tagline", value)}
          placeholder={t("taglinePlaceholder")}
          optional
        />

        <CustomDropdown
          label={tFields("industry")}
          name="industry"
          placeholder={t("industryPlaceholder")}
          value={form.industry}
          onChange={(value) => setField("industry", value)}
          options={localizedCompanyIndustryOptions(tVocabulary)}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
          <CountrySelect
            label={tFields("country")}
            name="country"
            value={form.country}
            onChange={(value) => setField("country", value)}
          />
          <FormField
            label={tFields("city")}
            name="city"
            value={form.city}
            onChange={(value) => setField("city", value)}
            placeholder="Ottawa"
            optional
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
          <FormField
            label={tFields("companyEmail")}
            name="email"
            type="email"
            value={form.email}
            onChange={(value) => setField("email", value)}
            error={errors.email}
            placeholder="careers@acme.com"
            optional
          />
          <FormField
            label={tFields("phone")}
            name="phone_number"
            type="tel"
            value={form.phone_number}
            onChange={(value) => setField("phone_number", value)}
            placeholder="+1 613 555 0178"
            optional
          />
        </div>

        <FormField
          label={tFields("website")}
          name="website"
          value={form.website}
          onChange={(value) => setField("website", value)}
          error={errors.website}
          placeholder="https://acme.com"
          optional
        />

        <CustomDropdown
          label={tFields("companySize")}
          name="size"
          placeholder={t("sizePlaceholder")}
          value={form.size}
          onChange={(value) => setField("size", value)}
          options={localizedCompanySizeOptions(tVocabulary)}
        />

        {/* Business registration — helps our team vet the organisation. */}
        <div className="mt-2 mb-4 rounded-lg border border-gray-200 bg-gray-50/60 p-4">
          <p className="text-sm font-semibold text-gray-900">
            {t("registrationHeading")}{" "}
            <span className="font-normal text-gray-400">
              {tFields("optional")}
            </span>
          </p>
          <p className="mb-3 text-xs text-gray-500">
            {t("registrationHelp")}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
            <FormField
              label={t("rcNumber")}
              name="rc_number"
              value={form.rc_number}
              onChange={(value) => setField("rc_number", value)}
              placeholder={t("rcPlaceholder")}
              optional
            />
            <FormField
              label={t("authority")}
              name="registration_authority"
              value={form.registration_authority}
              onChange={(value) => setField("registration_authority", value)}
              placeholder={t("authorityPlaceholder")}
              optional
            />
          </div>
        </div>

        <div className="flex flex-col gap-1 mb-4">
          <label
            htmlFor="about_company"
            className="block text-sm text-text-muted mb-1.5 md:mb-2 font-medium"
          >
            {tFields("about")}
            <span className="text-gray-400 font-normal ml-1">
              {tFields("optional")}
            </span>
          </label>
          <textarea
            id="about_company"
            name="about_company"
            rows={5}
            value={form.about_company}
            onChange={(event) => setField("about_company", event.target.value)}
            placeholder={t("aboutPlaceholder")}
            className="block w-full px-3 py-2 md:px-4 md:py-3 border border-gray-300 rounded-lg text-sm md:text-base outline-none transition-colors focus:border-gray-500 focus:ring-2 focus:ring-gray-300/60 bg-white"
            aria-describedby="about_company-count"
          />
          <p id="about_company-count" className="text-xs text-gray-500 mt-1">
            {t("characters", { count: form.about_company.length })}
          </p>
          {errors.about_company && (
            <p className="text-sm text-red-700 mt-1" role="alert">
              {errors.about_company}
            </p>
          )}
        </div>

        {/* Authorized-representative attestation — required. */}
        <label
          htmlFor="authorized_rep"
          className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 mb-2 cursor-pointer"
        >
          <input
            id="authorized_rep"
            type="checkbox"
            checked={authorizedRep}
            onChange={(e) => {
              setAuthorizedRep(e.target.checked);
              setErrors((prev) => {
                if (!prev.authorized) return prev;
                const next = { ...prev };
                delete next.authorized;
                return next;
              });
            }}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
          />
          <span className="text-sm text-gray-700">
            {t("attestation")}
          </span>
        </label>
        {errors.authorized && (
          <p className="text-sm text-red-700 mb-4" role="alert">
            {errors.authorized}
          </p>
        )}

        {submitError && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4"
          >
            <p className="text-sm text-red-700">{submitError}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 px-4 bg-primary hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-lg transition-colors"
        >
          {isSubmitting ? t("submitting") : t("submit")}
        </button>
      </form>
    </div>
  );
};

export default CompanyApplicationForm;
