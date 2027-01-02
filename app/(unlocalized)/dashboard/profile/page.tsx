"use client";

import React, { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { FIELD_LABEL } from "@/components/ui/fieldStyles";
import {
  localizedExperienceLevels,
  localizedIndustryOptions,
} from "@/lib/profile-options";
import { useUserProfile } from "@/hooks/useUserProfile";
import { usePatchProfile } from "@/hooks/usePatchProfile";
import { safeHttpUrl } from "@/lib/safe-url";
import { ProfileHeader } from "@/components/pages/profile/ProfileHeader";
import { ContactInfoCard } from "@/components/ui/ContactInfoCard";
import { WorkExperienceCard } from "@/components/ui/WorkExperienceCard";
import { EducationCard } from "@/components/ui/EducationCard";
import { DocumentsCard } from "@/components/ui/DocumentsCard";
import { SkillsCard, SkillsEditForm } from "@/components/ui/SkillsCard";
import { ProfileCompletionCard } from "@/components/ui/ProfileCompletionCard";
import { QuickActionsCard } from "@/components/ui/QuickActionsCard";
import { EditDialog } from "@/components/ui/EditDialog";
import {
  ContactInfoEditForm,
  ContactInfoFormData,
} from "@/components/pages/profile/ContactInfoEditForm";
import { AddExperienceForm } from "@/components/pages/profile/AddExperienceForm";
import { AddEducationForm } from "@/components/pages/profile/AddEducationForm";
import { UploadDocumentForm } from "@/components/pages/profile/UploadDocumentForm";
import { ErrorState } from "@/components/ui/ErrorState";
import { ProfilePreviewDialog } from "@/components/ui/ProfilePreviewDialog";
import { ImageUploadDialog } from "@/components/ui/ImageUploadDialog";
import { MAX_PROFILE_PHOTO_BYTES } from "@/lib/upload-limits";
import { getInitials } from "@/lib/initials";
import {
  uploadProfilePicture,
  deleteProfilePicture,
  getUserAttachments,
  uploadAttachment,
  deleteAttachment,
  getUploadSignature,
  uploadDirectToCloudinary,
} from "@/lib/api";
import { useToaster } from "@/components/ui/Toaster";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { WorkExperience, Education, UserDocument } from "@/types/api";
import { HiOutlineBriefcase, HiOutlinePencilSquare } from "react-icons/hi2";
import { CardSkeleton } from "@/components/ui/Skeleton";

type EditSection =
  | "contact"
  | "add-experience"
  | "edit-experience"
  | "add-education"
  | "edit-education"
  | "upload-document"
  | "photo"
  | "public-profile"
  | "professional-info"
  | "skills"
  | null;

export default function ProfilePage() {
  const { userProfile, profileCompletion, isLoading, isError, mutateProfile } =
    useUserProfile();
  const { patchProfile, isLoading: isPatching } = usePatchProfile(() => {
    mutateProfile();
  });
  const { showToast } = useToaster();
  const t = useTranslations("App.profile");
  const tSignup = useTranslations("Signup");
  const industryOptions = localizedIndustryOptions(tSignup);
  const experienceOptions = localizedExperienceLevels(tSignup);

  const [editSection, setEditSection] = useState<EditSection>(null);

  // Local state for experiences, education, and documents
  const [localExperiences, setLocalExperiences] = useState<WorkExperience[]>(
    [],
  );
  const [localEducation, setLocalEducation] = useState<Education[]>([]);
  const [localDocuments, setLocalDocuments] = useState<UserDocument[]>([]);
  const [localSkills, setLocalSkills] = useState<string[]>([]);

  // Editing index (null = adding new, number = editing existing)
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Form data for current add/edit operation
  const [experienceFormData, setExperienceFormData] = useState<WorkExperience>({
    position: "",
    company: "",
    start_date: "",
    end_date: "",
    description: "",
  });
  const [educationFormData, setEducationFormData] = useState<Education>({
    institution: "",
    degree: "",
    field_of_study: "",
    start_year: "",
    end_year: "",
  });
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  // Contact info form data
  const [contactFormData, setContactFormData] = useState<ContactInfoFormData>({
    phone_number: "",
    city: "",
    state_province: "",
    country: "",
  });

  // ─── Edit Public Profile form data ────────────────────────────────────────
  const [publicProfileForm, setPublicProfileForm] = useState({
    full_name: "",
    bio: "",
  });

  // ─── Edit Professional Info form data ─────────────────────────────────────
  const [professionalInfoForm, setProfessionalInfoForm] = useState({
    job_title: "",
    industry: "",
    years_of_experience: "",
  });

  /*
   * There were two more pieces of photo state here and neither ever held
   * anything. `photoFile` was declared with its value thrown away and set
   * only to null; `photoPreview` started null and was set only to null, so
   * the `if (photoPreview)` cleanup below it, and the revokeObjectURL inside
   * that, could never run. Both are left over from when this page owned the
   * photo picker. ImageUploadDialog owns the file and its object URL now.
   */
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);

  // ─── Profile Preview state ────────────────────────────────────────────────
  const [showPreview, setShowPreview] = useState(false);

  // Keep persisted profile collections in sync with server data
  useEffect(() => {
    if (userProfile) {
      setLocalExperiences(userProfile.work_experience || []);
      setLocalEducation(userProfile.education || []);
      setLocalSkills(userProfile.skills || []);
    }
  }, [
    userProfile?.work_experience,
    userProfile?.education,
    userProfile?.skills,
  ]);

  // Load attachments from backend
  useEffect(() => {
    let cancelled = false;
    async function loadAttachments() {
      try {
        const docs = await getUserAttachments();
        if (!cancelled) {
          setLocalDocuments(docs as UserDocument[]);
        }
      } catch (err) {
        console.error("Failed to load documents:", err);
      }
    }
    loadAttachments();
    return () => {
      cancelled = true;
    };
  }, []);

  // --- Contact handlers ---
  const handleEditContact = () => {
    if (userProfile) {
      setContactFormData({
        phone_number: userProfile.phone_number || "",
        city: userProfile.city || "",
        state_province: userProfile.state_province || "",
        country: userProfile.country || "",
      });
    }
    setEditSection("contact");
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await patchProfile({
        phone_number: contactFormData.phone_number,
        city: contactFormData.city,
        state_province: contactFormData.state_province,
        country: contactFormData.country,
      });
      setEditSection(null);
    } catch {
      showToast({
        type: "error",
        title: t("toasts.updateFailed"),
        description: t("toasts.contactFailed"),
      });
    }
  };

  // --- Edit Public Profile handlers ---
  const handleEditPublicProfile = () => {
    if (userProfile) {
      setPublicProfileForm({
        full_name: userProfile.full_name || "",
        bio: userProfile.bio || "",
      });
    }
    setEditSection("public-profile");
  };

  const handlePublicProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publicProfileForm.full_name.trim()) return;
    try {
      await patchProfile({
        full_name: publicProfileForm.full_name,
        bio: publicProfileForm.bio,
      });
      setEditSection(null);
    } catch {
      showToast({
        type: "error",
        title: t("toasts.updateFailed"),
        description: t("toasts.publicProfileFailed"),
      });
    }
  };

  // --- Edit Professional Info handlers ---
  const handleEditProfessionalInfo = () => {
    if (userProfile) {
      setProfessionalInfoForm({
        job_title: userProfile.job_title || "",
        industry: userProfile.industry || "",
        years_of_experience: userProfile.years_of_experience || "",
      });
    }
    setEditSection("professional-info");
  };

  const handleProfessionalInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await patchProfile({
        job_title: professionalInfoForm.job_title,
        industry: professionalInfoForm.industry,
        years_of_experience: professionalInfoForm.years_of_experience,
      });
      setEditSection(null);
    } catch {
      showToast({
        type: "error",
        title: t("toasts.updateFailed"),
        description: t("toasts.professionalFailed"),
      });
    }
  };

  // --- Work Experience handlers ---
  const handleAddExperience = () => {
    setEditingIndex(null);
    setExperienceFormData({
      position: "",
      company: "",
      start_date: "",
      end_date: "",
      description: "",
    });
    setEditSection("add-experience");
  };

  const handleEditExperience = (index: number) => {
    setEditingIndex(index);
    setExperienceFormData({ ...localExperiences[index] });
    setEditSection("edit-experience");
  };

  const handleDeleteExperience = async (index: number) => {
    const updated = localExperiences.filter((_, i) => i !== index);
    try {
      await patchProfile({ work_experience: updated });
      setLocalExperiences(updated);
    } catch {
      showToast({
        type: "error",
        title: t("toasts.deleteFailed"),
        description: t("toasts.experienceDeleteFailed"),
      });
    }
  };

  const handleExperienceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !experienceFormData.position.trim() ||
      !experienceFormData.company.trim()
    )
      return;

    const updatedList =
      editingIndex !== null
        ? localExperiences.map((exp, i) =>
            i === editingIndex ? experienceFormData : exp,
          )
        : [...localExperiences, experienceFormData];

    try {
      await patchProfile({ work_experience: updatedList });
      setLocalExperiences(updatedList);
      setEditSection(null);
      setEditingIndex(null);
    } catch {
      showToast({
        type: "error",
        title: t("toasts.saveFailed"),
        description: t("toasts.experienceSaveFailed"),
      });
    }
  };

  // --- Education handlers ---
  const handleAddEducation = () => {
    setEditingIndex(null);
    setEducationFormData({
      institution: "",
      degree: "",
      field_of_study: "",
      start_year: "",
      end_year: "",
    });
    setEditSection("add-education");
  };

  const handleEditEducation = (index: number) => {
    setEditingIndex(index);
    setEducationFormData({ ...localEducation[index] });
    setEditSection("edit-education");
  };

  const handleDeleteEducation = async (index: number) => {
    const updated = localEducation.filter((_, i) => i !== index);
    try {
      await patchProfile({ education: updated });
      setLocalEducation(updated);
    } catch {
      showToast({
        type: "error",
        title: t("toasts.deleteFailed"),
        description: t("toasts.educationDeleteFailed"),
      });
    }
  };

  const handleEducationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !educationFormData.institution.trim() ||
      !educationFormData.degree.trim()
    )
      return;

    const updatedList =
      editingIndex !== null
        ? localEducation.map((edu, i) =>
            i === editingIndex ? educationFormData : edu,
          )
        : [...localEducation, educationFormData];

    try {
      await patchProfile({ education: updatedList });
      setLocalEducation(updatedList);
      setEditSection(null);
      setEditingIndex(null);
    } catch {
      showToast({
        type: "error",
        title: t("toasts.saveFailed"),
        description: t("toasts.educationSaveFailed"),
      });
    }
  };

  // --- Document handlers ---
  const handleUploadDocument = () => {
    setUploadedFile(null);
    setEditSection("upload-document");
  };

  const handleDocumentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedFile) return;

    setIsUploadingDoc(true);
    try {
      // Optimistic update
      const tempId = `temp-${Date.now()}`;
      const tempDoc: UserDocument = {
        _id: tempId,
        name: uploadedFile.name,
        url: URL.createObjectURL(uploadedFile),
        file_type: uploadedFile.name.split(".").pop() || "pdf",
        file_size: uploadedFile.size,
        upload_date: new Date().toISOString(),
      };
      setLocalDocuments((prev) => [...prev, tempDoc]);
      setEditSection(null);

      // Call the API service passing the binary File object directly
      const res = await uploadAttachment(uploadedFile);

      setLocalDocuments(res.user_attachments as UserDocument[]);
      showToast({
        type: "success",
        title: t("toasts.documentUploaded"),
        description: t("toasts.documentUploadedBody"),
      });
    } catch (err) {
      console.error(err);
      try {
        const docs = await getUserAttachments();
        setLocalDocuments(docs as UserDocument[]);
      } catch {}
      showToast({
        type: "error",
        title: t("toasts.uploadFailed"),
        description: t("toasts.documentUploadFailed"),
      });
    } finally {
      setUploadedFile(null);
      setIsUploadingDoc(false);
    }
  };

  const handleDownloadDocument = (doc: UserDocument) => {
    const url = safeHttpUrl(doc.url);
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const handleViewDocument = (doc: UserDocument) => {
    const url = safeHttpUrl(doc.url);
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const handleDeleteDocument = async (doc: UserDocument) => {
    if (!doc._id) return;

    setDeletingDocId(doc._id);
    const originalDocs = [...localDocuments];
    setLocalDocuments((prev) => prev.filter((d) => d._id !== doc._id));

    try {
      const updated = await deleteAttachment(doc._id);
      setLocalDocuments(updated as UserDocument[]);
      showToast({
        type: "success",
        title: t("toasts.documentDeleted"),
        description: t("toasts.documentDeletedBody"),
      });
    } catch (err) {
      console.error(err);
      setLocalDocuments(originalDocs);
      showToast({
        type: "error",
        title: t("toasts.deleteFailed"),
        description: t("toasts.documentDeleteFailed"),
      });
    } finally {
      setDeletingDocId(null);
    }
  };

  const handleCloseDialog = () => {
    setEditSection(null);
    setEditingIndex(null);
  };

  // --- Photo handlers ---
  const handleChangePhoto = () => {
    setEditSection("photo");
  };

  /**
   * Just the three hops. The dialog owns the busy state, keeps itself open on
   * failure and shows the reason inline, so this no longer toasts the error
   * and no longer rethrows a flattened one. It must still throw, because that
   * is how the dialog learns the upload did not land.
   */
  const handlePhotoSave = async (croppedFile: File) => {
    const signatureData = await getUploadSignature("profile_picture");
    const uploadRes = await uploadDirectToCloudinary(croppedFile, signatureData);
    await uploadProfilePicture(uploadRes.secure_url);
    mutateProfile();
    showToast({
      type: "success",
      title: t("toasts.photoUpdated"),
      description: t("toasts.photoUpdatedBody"),
    });
  };

  const handleDeletePhoto = async () => {
    await deleteProfilePicture();
    mutateProfile();
  };

  // --- Skills handlers ---
  const handleEditSkills = () => {
    setEditSection("skills");
  };

  const handleSkillsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await patchProfile({ skills: localSkills });
      setEditSection(null);
    } catch {
      showToast({
        type: "error",
        title: t("toasts.updateFailed"),
        description: t("toasts.skillsFailed"),
      });
    }
  };

  // Handle section click from profile completion card
  const handleSectionClick = (section: string) => {
    const sectionMap: Record<string, () => void> = {
      full_name: handleEditPublicProfile,
      picture: handleChangePhoto,
      bio: handleEditPublicProfile,
      phone_number: handleEditContact,
      location: handleEditContact,
      job_title: handleEditProfessionalInfo,
      industry: handleEditProfessionalInfo,
      years_of_experience: handleEditProfessionalInfo,
      work_experience: handleAddExperience,
      education: handleAddEducation,
      documents: handleUploadDocument,
      skills: handleEditSkills,
    };

    const handler = sectionMap[section];
    if (handler) handler();
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="max-w-screen-xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Main content */}
          <div className="space-y-4 md:space-y-6 lg:col-span-2">
            {/* Profile Header */}
            <CardSkeleton className="p-6">
              <div className="flex items-center gap-6 tablet:flex-col">
                <div className="w-[120px] h-[120px] rounded-full bg-gray-200 shrink-0" />
                <div className="flex-1 space-y-3">
                  <div className="h-7 w-48 bg-gray-200 rounded-md" />
                  <div className="h-5 w-36 bg-gray-200 rounded" />
                  <div className="h-4 w-44 bg-gray-200 rounded" />
                  <div className="flex gap-2 mt-1">
                    <div className="w-6 h-6 bg-gray-200 rounded" />
                    <div className="w-6 h-6 bg-gray-200 rounded" />
                    <div className="w-6 h-6 bg-gray-200 rounded" />
                  </div>
                </div>
                <div className="h-9 w-32 bg-gray-200 rounded-lg shrink-0 tablet:w-full" />
              </div>
            </CardSkeleton>

            {/* Professional Info */}
            <CardSkeleton className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-5 h-5 bg-gray-200 rounded" />
                <div className="h-5 w-48 bg-gray-200 rounded" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i}>
                    <div className="h-3 w-20 bg-gray-200 rounded mb-2" />
                    <div className="h-4 w-28 bg-gray-200 rounded" />
                  </div>
                ))}
              </div>
            </CardSkeleton>

            {/* Contact Info */}
            <CardSkeleton className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-5 h-5 bg-gray-200 rounded" />
                <div className="h-5 w-40 bg-gray-200 rounded" />
              </div>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-gray-200 rounded" />
                    <div className="h-4 w-40 bg-gray-200 rounded" />
                  </div>
                ))}
              </div>
            </CardSkeleton>

            {/* Skills */}
            <CardSkeleton className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-5 h-5 bg-gray-200 rounded" />
                <div className="h-5 w-20 bg-gray-200 rounded" />
              </div>
              <div className="flex flex-wrap gap-2">
                {[80, 60, 100, 70, 50, 90].map((w, i) => (
                  <div
                    key={i}
                    className="h-7 bg-gray-200 rounded-full"
                    style={{ width: `${w}px` }}
                  />
                ))}
              </div>
            </CardSkeleton>

            {/* Work Experience */}
            <CardSkeleton className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-5 h-5 bg-gray-200 rounded" />
                <div className="h-5 w-40 bg-gray-200 rounded" />
              </div>
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="border-l-2 border-gray-200 pl-4">
                    <div className="h-4 w-36 bg-gray-200 rounded mb-2" />
                    <div className="h-3 w-28 bg-gray-200 rounded mb-1" />
                    <div className="h-3 w-24 bg-gray-200 rounded" />
                  </div>
                ))}
              </div>
            </CardSkeleton>

            {/* Education */}
            <CardSkeleton className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-5 h-5 bg-gray-200 rounded" />
                <div className="h-5 w-28 bg-gray-200 rounded" />
              </div>
              <div className="border-l-2 border-gray-200 pl-4">
                <div className="h-4 w-40 bg-gray-200 rounded mb-2" />
                <div className="h-3 w-32 bg-gray-200 rounded mb-1" />
                <div className="h-3 w-20 bg-gray-200 rounded" />
              </div>
            </CardSkeleton>

            {/* Documents */}
            <CardSkeleton className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-5 h-5 bg-gray-200 rounded" />
                <div className="h-5 w-28 bg-gray-200 rounded" />
              </div>
              <div className="h-4 w-52 bg-gray-200 rounded" />
            </CardSkeleton>
          </div>

          {/* Sidebar */}
          <div className="space-y-4 md:space-y-6 lg:col-span-1 hidden lg:block">
            {/* Profile Completion */}
            <CardSkeleton className="p-6">
              <div className="h-5 w-40 bg-gray-200 rounded mb-4" />
              <div className="h-2 w-full bg-gray-200 rounded-full mb-3" />
              <div className="h-4 w-16 bg-gray-200 rounded mb-4" />
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-gray-200 rounded-full" />
                    <div className="h-3 w-28 bg-gray-200 rounded" />
                  </div>
                ))}
              </div>
            </CardSkeleton>

            {/* Quick Actions */}
            <CardSkeleton className="p-6">
              <div className="h-5 w-32 bg-gray-200 rounded mb-4" />
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 bg-gray-200 rounded-lg" />
                ))}
              </div>
            </CardSkeleton>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (isError || !userProfile) {
    return (
      <div className="max-w-screen-xl mx-auto">
        <ErrorState
          title={t("loadError.title")}
          message={t("loadError.message")}
          onRetry={() => mutateProfile()}
        />
      </div>
    );
  }

  // Build the API user profile from our mapped profile
  const email = userProfile.email || "";

  // "Toronto, ON, Canada" — the province is what distinguishes the several
  // Londons and Hamiltons a Canadian board actually has to deal with.
  const displayLocation = [
    userProfile.city,
    userProfile.state_province,
    userProfile.country,
  ]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(", ");

  return (
    <AuthGuard>
      <div className="max-w-screen-xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 items-start">
          {/* Main content */}
          <div className="space-y-4 md:space-y-6 lg:col-span-2">
            {/* Profile Header */}
            <div id="profile-header">
              <ProfileHeader
                name={userProfile.full_name}
                avatar={userProfile.picture}
                location={displayLocation}
                bio={userProfile.bio || undefined}
                jobTitle={userProfile.job_title || undefined}
                jobSeekingStatus={userProfile.job_seeking_settings?.status}
                completionPercentage={profileCompletion.percentage}
                onEditProfile={handleEditPublicProfile}
                onPreview={() => setShowPreview(true)}
                onChangePhoto={handleChangePhoto}
              />
            </div>

            {/* Professional Info Card */}
            <div id="professional-info-card">
              <div className={`${PANEL_SURFACE} p-4 md:p-6`}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <HiOutlineBriefcase className="w-5 h-5 text-red-500" />
                    <h3 className="text-lg md:text-xl font-bold text-gray-900">
                      {t("professional.title")}
                    </h3>
                  </div>
                  <button
                    onClick={handleEditProfessionalInfo}
                    className="flex items-center gap-1.5 px-4 py-2 md:px-5 md:py-2.5 min-h-[44px] bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium text-sm md:text-base"
                    aria-label={t("professional.editAria")}
                  >
                    <HiOutlinePencilSquare className="text-base md:text-lg" />
                    {t("common.edit")}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">{t("professional.jobTitle")}</p>
                    <p className="text-sm text-gray-900 font-medium">
                      {userProfile.job_title || (
                        <span className="text-gray-400 italic font-normal">
                          {t("common.notSet")}
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">{t("professional.industry")}</p>
                    <p className="text-sm text-gray-900 font-medium">
                      {industryOptions.find(
                        (o) => o.value === userProfile.industry,
                      )?.label ||
                        userProfile.industry || (
                        <span className="text-gray-400 italic font-normal">
                          {t("common.notSet")}
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      {t("professional.years")}
                    </p>
                    <p className="text-sm text-gray-900 font-medium">
                      {experienceOptions.find(
                        (o) => o.value === userProfile.years_of_experience,
                      )?.label ||
                        userProfile.years_of_experience || (
                        <span className="text-gray-400 italic font-normal">
                          {t("common.notSet")}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Info Card */}
            <div id="contact-info-card">
              <ContactInfoCard
                phoneNumber={userProfile.phone_number}
                location={displayLocation}
                email={email}
                onEdit={handleEditContact}
              />
            </div>

            {/* Skills Card */}
            <div id="skills-card">
              <SkillsCard skills={localSkills} onEdit={handleEditSkills} />
            </div>

            {/* Work Experience Card */}
            <div id="work-experience-card">
              <WorkExperienceCard
                experiences={localExperiences}
                onAdd={handleAddExperience}
                onEdit={handleEditExperience}
                onDelete={handleDeleteExperience}
              />
            </div>

            {/* Education Card */}
            <div id="education-card">
              <EducationCard
                education={localEducation}
                onAdd={handleAddEducation}
                onEdit={handleEditEducation}
                onDelete={handleDeleteEducation}
              />
            </div>

            {/* Documents Card */}
            <div id="documents-card">
              <DocumentsCard
                documents={localDocuments}
                onUpload={handleUploadDocument}
                onDownload={handleDownloadDocument}
                onDelete={handleDeleteDocument}
                onView={handleViewDocument}
                isUploading={isUploadingDoc}
                deletingDocId={deletingDocId || undefined}
              />
            </div>
          </div>

          {/* Sidebar — stays in view (below the sticky navbar) while the
              profile sections scroll. self-start keeps the grid item at its
              natural height so sticky can engage. */}
          <div className="space-y-4 md:space-y-6 lg:col-span-1 lg:sticky lg:top-24 lg:self-start">
            {profileCompletion.percentage <= 75 && (
              <ProfileCompletionCard
                completion={profileCompletion}
                onSectionClick={handleSectionClick}
              />
            )}
            <QuickActionsCard
              appliedJobsCount={userProfile.applied_jobs_count ?? 0}
              savedJobsCount={userProfile.saved_jobs_count ?? 0}
            />
          </div>
        </div>

        {/* ─── Edit Public Profile Dialog ─── */}
        <EditDialog
          isOpen={editSection === "public-profile"}
          title={t("publicProfileDialog.title")}
          onClose={handleCloseDialog}
          onSubmit={handlePublicProfileSubmit}
          isSubmitting={isPatching}
        >
          <div className="space-y-4 md:space-y-6">
            <div>
              <label className={FIELD_LABEL}>
                {t("publicProfileDialog.fullName")}
              </label>
              <input
                type="text"
                value={publicProfileForm.full_name}
                onChange={(e) =>
                  setPublicProfileForm((p) => ({
                    ...p,
                    full_name: e.target.value,
                  }))
                }
                className="form-input"
                placeholder={t("publicProfileDialog.fullNamePlaceholder")}
              />
            </div>
            <div>
              <label className={FIELD_LABEL}>
                {t("publicProfileDialog.bio")}
              </label>
              <textarea
                value={publicProfileForm.bio}
                onChange={(e) =>
                  setPublicProfileForm((p) => ({ ...p, bio: e.target.value }))
                }
                rows={5}
                className="form-input resize-none"
                placeholder={t("publicProfileDialog.bioPlaceholder")}
              />
              <p className="text-sm text-gray-500 mt-1.5">
                {t("publicProfileDialog.characters", {
                  count: publicProfileForm.bio.length,
                })}
              </p>
            </div>
          </div>
        </EditDialog>

        {/* ─── Edit Professional Info Dialog ─── */}
        <EditDialog
          isOpen={editSection === "professional-info"}
          title={t("professionalDialog.title")}
          onClose={handleCloseDialog}
          onSubmit={handleProfessionalInfoSubmit}
          isSubmitting={isPatching}
        >
          <div className="space-y-4 md:space-y-6">
            <div>
              <label className={FIELD_LABEL}>
                {t("professional.jobTitle")}
              </label>
              <input
                type="text"
                value={professionalInfoForm.job_title}
                onChange={(e) =>
                  setProfessionalInfoForm((p) => ({
                    ...p,
                    job_title: e.target.value,
                  }))
                }
                className="form-input"
                placeholder={t("professionalDialog.jobTitlePlaceholder")}
              />
            </div>
            <CustomDropdown
              label={t("professional.industry")}
              name="profile-industry"
              placeholder={t("professionalDialog.industryPlaceholder")}
              value={professionalInfoForm.industry}
              onChange={(value) =>
                setProfessionalInfoForm((p) => ({ ...p, industry: value }))
              }
              options={industryOptions}
            />
            <CustomDropdown
              label={t("professional.years")}
              name="profile-experience-years"
              placeholder={t("professionalDialog.experiencePlaceholder")}
              value={professionalInfoForm.years_of_experience}
              onChange={(value) =>
                setProfessionalInfoForm((p) => ({
                  ...p,
                  years_of_experience: value,
                }))
              }
              options={experienceOptions}
            />
          </div>
        </EditDialog>

        {/* Contact Info Edit Dialog */}
        <EditDialog
          isOpen={editSection === "contact"}
          title={t("dialogs.contact")}
          onClose={handleCloseDialog}
          onSubmit={handleContactSubmit}
          isSubmitting={isPatching}
        >
          <ContactInfoEditForm
            initialData={contactFormData}
            onDataChange={setContactFormData}
          />
        </EditDialog>

        {/* Add Work Experience Dialog */}
        <EditDialog
          isOpen={editSection === "add-experience"}
          title={t("dialogs.addExperienceTitle")}
          onClose={handleCloseDialog}
          onSubmit={handleExperienceSubmit}
          isSubmitting={isPatching}
          submitLabel={t("dialogs.addExperience")}
        >
          <AddExperienceForm onDataChange={setExperienceFormData} />
        </EditDialog>

        {/* Edit Work Experience Dialog */}
        <EditDialog
          isOpen={editSection === "edit-experience"}
          title={t("dialogs.editExperience")}
          onClose={handleCloseDialog}
          onSubmit={handleExperienceSubmit}
          isSubmitting={isPatching}
        >
          <AddExperienceForm
            initialData={experienceFormData}
            onDataChange={setExperienceFormData}
          />
        </EditDialog>

        {/* Add Education Dialog */}
        <EditDialog
          isOpen={editSection === "add-education"}
          title={t("dialogs.addEducationTitle")}
          onClose={handleCloseDialog}
          onSubmit={handleEducationSubmit}
          isSubmitting={isPatching}
          submitLabel={t("dialogs.addEducation")}
        >
          <AddEducationForm onDataChange={setEducationFormData} />
        </EditDialog>

        {/* Edit Education Dialog */}
        <EditDialog
          isOpen={editSection === "edit-education"}
          title={t("dialogs.editEducation")}
          onClose={handleCloseDialog}
          onSubmit={handleEducationSubmit}
          isSubmitting={isPatching}
        >
          <AddEducationForm
            initialData={educationFormData}
            onDataChange={setEducationFormData}
          />
        </EditDialog>

        {/* Upload Document Dialog */}
        <EditDialog
          isOpen={editSection === "upload-document"}
          title={t("dialogs.uploadDocument")}
          onClose={handleCloseDialog}
          onSubmit={handleDocumentSubmit}
          isSubmitting={false}
          submitLabel={t("dialogs.upload")}
        >
          <UploadDocumentForm onFileSelected={setUploadedFile} />
        </EditDialog>

        {/* Photo Upload & Edit Dialog */}
        <ImageUploadDialog
          isOpen={editSection === "photo"}
          onClose={handleCloseDialog}
          title={t("photoDialog.title")}
          headline={t("photoDialog.headline", {
            name: userProfile.full_name,
          })}
          description={t("photoDialog.description")}
          output={{ width: 1200, height: 1200 }}
          mask="circle"
          maxBytes={MAX_PROFILE_PHOTO_BYTES}
          currentImageUrl={userProfile.picture || undefined}
          placeholder={
            <span className="text-4xl font-medium text-gray-600">
              {getInitials(userProfile.full_name)}
            </span>
          }
          allowCamera
          onSubmit={handlePhotoSave}
          onRemove={handleDeletePhoto}
        />

        {/* Skills Edit Dialog */}
        <EditDialog
          isOpen={editSection === "skills"}
          title={t("dialogs.editSkills")}
          onClose={handleCloseDialog}
          onSubmit={handleSkillsSubmit}
          isSubmitting={isPatching}
        >
          <SkillsEditForm
            skills={localSkills}
            onSkillsChange={setLocalSkills}
          />
        </EditDialog>

        {/* Profile Preview Dialog */}
        <ProfilePreviewDialog
          isOpen={showPreview}
          onClose={() => setShowPreview(false)}
          profile={{
            name: userProfile.full_name,
            avatar: userProfile.picture,
            bio: userProfile.bio || undefined,
            job_title: userProfile.job_title || undefined,
            location: displayLocation,
            job_seeking_status: userProfile.job_seeking_settings?.status,
            skills: localSkills,
            work_experience: localExperiences,
            education: localEducation,
            industry: userProfile.industry || undefined,
            years_of_experience: userProfile.years_of_experience || undefined,
          }}
        />
      </div>
    </AuthGuard>
  );
}
