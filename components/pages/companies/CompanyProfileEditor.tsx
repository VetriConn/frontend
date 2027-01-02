"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ImageUploadDialog } from "@/components/ui/ImageUploadDialog";
import {
  MAX_COMPANY_BANNER_BYTES,
  MAX_COMPANY_LOGO_BYTES,
} from "@/lib/upload-limits";
import { localizedCompanyIndustryOptions } from "@/lib/company-fields";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import {
  HiOutlineBuildingOffice2,
  HiOutlinePhoto,
} from "react-icons/hi2";
import {
  updateCompany,
  uploadCompanyLogo,
  uploadCompanyBanner,
  type Company,
  type CompanyProfileInput,
  type CompanyRole,
} from "@/lib/api";
import { useToaster } from "@/components/ui/Toaster";
import { FormField } from "@/components/ui/FormField";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

/**
 * Company profile editor. Owners and admins only — read-only for recruiters,
 * matching the server's `requireCompanyRole("owner", "admin")`.
 */

interface CompanyProfileEditorProps {
  company: Company;
  myRole: CompanyRole | null;
  onChanged: () => void;
}

type FormState = Required<CompanyProfileInput>;

const toFormState = (company: Company): FormState => ({
  name: company.name || "",
  industry: company.industry || "",
  city: company.city || "",
  state_province: company.state_province || "",
  country: company.country || "",
  phone_number: company.phone_number || "",
  email: company.email || "",
  website: company.website || "",
  size: company.size || "",
  about_company: company.about_company || "",
  tagline: company.tagline || "",
  rc_number: company.rc_number || "",
  registration_authority: company.registration_authority || "",
});


/** The fields whose value differs from the saved company. */
const changedFields = (
  saved: FormState,
  current: FormState,
): CompanyProfileInput => {
  const changes: CompanyProfileInput = {};
  for (const key of Object.keys(current) as Array<keyof FormState>) {
    if (current[key] !== saved[key]) changes[key] = current[key];
  }
  return changes;
};

const CompanyProfileEditor = ({
  company,
  myRole,
  onChanged,
}: CompanyProfileEditorProps) => {
  const t = useTranslations("App.companies.editor");
  const tFields = useTranslations("App.companies.fields");
  const tErrors = useTranslations("App.companies.errors");
  const tVocabulary = useTranslations("App.companies.vocabulary");
  const { showToast } = useToaster();
  const canEdit = myRole === "owner" || myRole === "admin";

  const [form, setForm] = useState<FormState>(() => toFormState(company));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [assetDialog, setAssetDialog] = useState<"logo" | "banner" | null>(
    null,
  );


  // Re-seed when the company reloads after a save or an upload.
  useEffect(() => {
    setForm(toFormState(company));
  }, [company]);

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
    if (
      form.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
    ) {
      next.email = tErrors("email");
    }
    if (form.website && !/^https?:\/\/.+\..+/.test(form.website)) {
      next.website = tErrors("website");
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // Only what the person changed is sent. Sending every field sent blanks the
  // server refused (an empty email or website), so a company without them
  // could not save at all, and it re-sent identity fields nobody touched.
  // An emptied field is sent as "", which removes it.
  const changes = changedFields(toFormState(company), form);
  const hasChanges = Object.keys(changes).length > 0;

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hasChanges || !validate()) return;

    setIsSaving(true);
    try {
      await updateCompany(company._id, changes);
      showToast({
        type: "success",
        title: t("updatedTitle"),
        description: t("updatedDescription"),
      });
      onChanged();
    } catch (err) {
      showToast({
        type: "error",
        title: t("saveFailed"),
        description:
          err instanceof Error ? err.message : t("tryAgain"),
      });
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Both assets now go through the same dialog the user avatar uses, which is
   * the point of the change: these two buttons sat beside each other offering
   * a bare file picker while a person's own photo got a full editor.
   *
   * The dialog owns the busy state, the inline error and closing itself, so
   * these are the network call and the toast. They must throw on failure,
   * because that is how the dialog knows to stay open and say why.
   *
   * The size ceilings come from lib/upload-limits, which mirrors the server.
   * The flat 5MB this replaces was wrong in both directions: it refused
   * banners the server would have taken, and accepted logos it would not.
   */
  const handleAssetSubmit = async (asset: "logo" | "banner", file: File) => {
    if (asset === "logo") {
      await uploadCompanyLogo(company._id, file);
    } else {
      await uploadCompanyBanner(company._id, file);
    }
    showToast({
      type: "success",
      title: asset === "logo" ? t("logoUpdated") : t("bannerUpdated"),
      description: t("imageLive"),
    });
    onChanged();
  };

  return (
    <section className={`${PANEL_SURFACE} p-6`}>
      <h2 className="text-lg font-semibold text-gray-900 mb-1">
        {t("heading")}
      </h2>
      <p className="text-sm text-gray-500 mb-5">
        {canEdit ? t("canEdit") : t("readOnly")}
      </p>

      {/* Branding */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden shrink-0">
          {company.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={company.logo_url}
              alt={t("logoAlt", { company: company.name })}
              className="w-full h-full object-cover"
            />
          ) : (
            <HiOutlineBuildingOffice2 className="w-7 h-7 text-gray-400" />
          )}
        </div>

        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAssetDialog("logo")}
              className="inline-flex items-center gap-2 min-h-[44px] py-2 px-3.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium text-sm rounded-lg transition-colors"
            >
              <HiOutlinePhoto className="w-4 h-4" aria-hidden="true" />
              {t("changeLogo")}
            </button>

            <button
              type="button"
              onClick={() => setAssetDialog("banner")}
              className="inline-flex items-center gap-2 min-h-[44px] py-2 px-3.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium text-sm rounded-lg transition-colors"
            >
              <HiOutlinePhoto className="w-4 h-4" aria-hidden="true" />
              {t("changeBanner")}
            </button>
          </div>
        )}

        {/* Siblings of the form, never nested inside another dialog. Both are
            the same component the profile photo uses; only the output shape,
            the ceiling and the words differ. */}
        <ImageUploadDialog
          isOpen={assetDialog === "logo"}
          onClose={() => setAssetDialog(null)}
          title={t("logoTitle")}
          headline={t("logoHeadline", { company: company.name })}
          description={t("logoDescription")}
          output={{ width: 1200, height: 1200 }}
          mask="rect"
          maxBytes={MAX_COMPANY_LOGO_BYTES}
          currentImageUrl={company.logo_url || undefined}
          placeholder={
            <HiOutlineBuildingOffice2
              className="w-16 h-16 text-gray-400"
              aria-hidden="true"
            />
          }
          onSubmit={(file) => handleAssetSubmit("logo", file)}
        />

        <ImageUploadDialog
          isOpen={assetDialog === "banner"}
          onClose={() => setAssetDialog(null)}
          title={t("bannerTitle")}
          headline={t("bannerHeadline", { company: company.name })}
          description={t("bannerDescription")}
          output={{ width: 1600, height: 300 }}
          mask="rect"
          maxBytes={MAX_COMPANY_BANNER_BYTES}
          currentImageUrl={company.banner_url || undefined}
          placeholder={
            <HiOutlinePhoto className="w-10 h-10 text-gray-400" aria-hidden="true" />
          }
          onSubmit={(file) => handleAssetSubmit("banner", file)}
        />

      </div>

      <form onSubmit={handleSave} noValidate>
        <fieldset disabled={!canEdit} className="border-0 p-0 m-0">
          <FormField
            label={tFields("companyName")}
            name="company_name"
            value={form.name}
            onChange={(value) => setField("name", value)}
            error={errors.name}
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
            {/* Same vocabulary as the application form — this was a free-
                text field that could overwrite the stored slug with prose. */}
            <CustomDropdown
              label={tFields("industry")}
              name="company_industry"
              placeholder={t("industryPlaceholder")}
              value={form.industry}
              onChange={(value) => setField("industry", value)}
              options={localizedCompanyIndustryOptions(tVocabulary)}
            />
            <FormField
              label={tFields("companySize")}
              name="size"
              value={form.size}
              onChange={(value) => setField("size", value)}
              optional
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
            <FormField
              label={tFields("city")}
              name="company_city"
              value={form.city}
              onChange={(value) => setField("city", value)}
              optional
            />
            <FormField
              label={tFields("country")}
              name="company_country"
              value={form.country}
              onChange={(value) => setField("country", value)}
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
              optional
            />
            <FormField
              label={tFields("phone")}
              name="company_phone"
              type="tel"
              value={form.phone_number}
              onChange={(value) => setField("phone_number", value)}
              optional
            />
          </div>

          <FormField
            label={tFields("website")}
            name="company_website"
            value={form.website}
            onChange={(value) => setField("website", value)}
            error={errors.website}
            placeholder="https://acme.com"
            optional
          />

          <div className="flex flex-col gap-1 mb-4">
            <label
              htmlFor="company_about"
              className="block text-sm text-text-muted mb-1.5 md:mb-2 font-medium"
            >
              {tFields("about")}
              <span className="text-gray-400 font-normal ml-1">
                {tFields("optional")}
              </span>
            </label>
            <textarea
              id="company_about"
              rows={5}
              value={form.about_company}
              onChange={(e) => setField("about_company", e.target.value)}
              className="block w-full px-3 py-2 md:px-4 md:py-3 border border-gray-300 rounded-lg text-sm md:text-base outline-none transition-colors focus:border-gray-500 focus:ring-2 focus:ring-gray-300/60 bg-white disabled:bg-gray-100"
            />
          </div>

          {canEdit && (
            <button
              type="submit"
              disabled={isSaving || !hasChanges}
              className="py-2.5 px-5 bg-primary hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-lg transition-colors"
            >
              {isSaving ? t("saving") : t("save")}
            </button>
          )}
        </fieldset>
      </form>
    </section>
  );
};

export default CompanyProfileEditor;
