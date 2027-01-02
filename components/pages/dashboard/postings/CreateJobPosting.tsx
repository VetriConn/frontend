"use client";

import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { mutate } from "swr";
import {
  HiOutlineBriefcase,
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlineClipboardDocument,
} from "react-icons/hi2";
import { useToaster } from "@/components/ui/Toaster";
import { StepHiring } from "@/components/pages/dashboard/postings/HiringStep";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useMyCompanies } from "@/hooks/useCompanies";
import { canPostJobsFor } from "@/lib/api";
import {
  createPosting,
  getMyPosting,
  updatePosting,
} from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import type { PostedJobDetail } from "@/types/api";
import {
  EmptyResponseError,
  type CreateJobInput,
} from "@/lib/api/postings";
import {
  INDUSTRIES,
  JOB_TYPES as JOB_TYPE_VALUES,
  WORK_ARRANGEMENTS as WORK_ARRANGEMENT_VALUES,
  EXPERIENCE_LEVELS as EXPERIENCE_LEVEL_VALUES,
  PHYSICAL_DEMANDS as PHYSICAL_DEMAND_VALUES,
  WORK_SCHEDULES as WORK_SCHEDULE_VALUES,
  PAYMENT_TYPES as PAYMENT_TYPE_VALUES,
  MIN_QUALIFICATIONS as MIN_QUALIFICATION_VALUES,
  SECURITY_CLEARANCES as SECURITY_CLEARANCE_VALUES,
  LANGUAGES as LANGUAGE_VALUES,
  BENEFITS as BENEFIT_VALUES,
  CURRENCIES as CURRENCY_VALUES,
} from "@/lib/job-fields";
import {
  WIZARD_STEPS,
  LITE_STEPS,
  INITIAL_FORM_DATA,
  FIELD_STEP,
  applyFieldChange,
  asVocab,
  cleanScreeningQuestions,
  cleanFaqs,
  cleanStages,
  linesToList,
  listForUpdate,
  serverFieldProblems,
  stepProblems,
  withVolunteerPayRule,
  type BuilderMode,
  type JobFormData,
  type FormErrors,
  type MarkedField,
} from "./jobForm";
import {
  StepJobDetails,
  StepDescription,
  StepRequirements,
  StepSalaryLocation,
  StepEssentials,
  StepReview,
  VerticalStepper,
} from "./steps";
import { SelectField } from "@/components/ui/formKit";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

/**
 * The job builder's orchestrator: mode selection (full vs lite), step state,
 * validation, draft/publish submission, and the wizard shell. The data layer
 * lives in ./jobForm, each step in ./steps, and the field kit in
 * components/ui/formKit, which the rest of the app now shares.
 * This file used to carry all of it at once (2,100+ lines, #47).
 */

/** ISO datetime (or plain date) → the YYYY-MM-DD an <input type="date"> shows. */
/**
 * Brings a form field into view and puts focus on it. Every field's id is
 * its key in the form's errors, so the key is all this needs. A field that
 * is not on screen is left alone.
 */
function focusField(id: string): void {
  const field = document.getElementById(id);
  if (!field) return;
  field.scrollIntoView?.({ block: "center", behavior: "smooth" });
  field.focus?.({ preventScroll: true });
}

function toDateInputValue(value: string | undefined): string {
  if (!value) return "";
  return value.slice(0, 10);
}

const CreateJobPosting = ({
  variant = "full",
}: {
  /** "lite" is the 2-step quick-post path; "full" is the complete builder. */
  variant?: "full" | "lite";
} = {}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToaster();
  const t = useTranslations("App.postings.builder");
  const tProblems = useTranslations("App.postings.problems");
  const tErrors = useTranslations("App.postings.errors");
  const { userProfile } = useUserProfile();
  const [currentStep, setCurrentStep] = useState(1);
  const [modeRequest, setModeRequest] = useState<"full" | "lite">(variant);
  const [formData, setFormData] = useState<JobFormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDraftLoading, setIsDraftLoading] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string>("");

  // What the employer picked in "Post as": a company id, the empty string for
  // "myself, as an individual", or null while nothing has been picked. Null
  // and "" are kept apart on purpose. They were one value, so "has not
  // chosen" could only be read as "chose individual", and quick post filed a
  // company owner's posting under them personally without a word.
  const [postAsChoice, setPostAsChoice] = useState<string | null>(null);
  const { approvedCompanies, pendingCompany, isLoading: companiesLoading } =
    useMyCompanies();

  // Companies this user may post under: approved, and they're an owner/admin.
  // Recruiters can review applicants but not create postings, matching the
  // server's check — so the control simply won't list those companies.
  //
  // Memoised because the company it resolves to feeds buildPayload's
  // dependency array; a fresh array each render leaves the compiler unable to
  // preserve that callback's memoisation. useMyCompanies memoises its own
  // derived lists for the same reason, so this dependency is stable.
  const postableCompanies = useMemo(
    () =>
      approvedCompanies.filter((company) =>
        canPostJobsFor(company, userProfile?.id),
      ),
    [approvedCompanies, userProfile?.id],
  );

  /**
   * The full builder is a company surface.
   *
   * Its extra fields — screening questions, hiring stages, an FAQ, the
   * benefits and accessibility columns that drive matching — describe an
   * employer with a hiring process, and the postings they produce are owned
   * by a company workspace where teammates can work the applicants. An
   * individual quick-posting a single role has no workspace to put any of
   * that in, so the builder is gated on holding a Company Page rather than
   * merely offered and then half-applicable.
   *
   * `companiesLoading` guards the gate itself: the list arrives over the
   * network, so before it lands every account looks companyless. Deciding on
   * that would bounce a company owner into quick-post for a beat and tell
   * them to create the company they already have.
   */
  const hasCompany = postableCompanies.length > 0;
  const companyGateResolved = !companiesLoading;

  // Editing is gated the same way, so the wizard waits for the company answer
  // either way — which mode a posting is edited in is not knowable until the
  // list has landed.
  const modeResolved = companyGateResolved;

  /**
   * The toggle records what was ASKED for; the gate decides what runs. Derived
   * rather than corrected in an effect — an effect that rewrote stored state
   * once the company list landed would render the six-step builder first and
   * cascade a second render to replace it, which is the flash `modeResolved`
   * exists to prevent.
   *
   * Before the list lands this reads "lite", and nothing renders from it: the
   * wizard body waits on `modeResolved`, so no step is ever entered under a
   * mode the gate has not confirmed.
   *
   * Editing is gated identically. An account with no company edits its posting
   * through the essentials, and nothing is lost by that: the form loads every
   * column the job has and the payload submits all of them, so the fields this
   * mode doesn't show are sent back exactly as they were.
   */
  const builderMode: BuilderMode =
    modeRequest === "full" && !hasCompany ? "lite" : modeRequest;

  /**
   * Who the posting will belong to, as against what has been picked.
   *
   * The default is the same in both modes: an account that can post for a
   * company posts as that company until it says otherwise. Quick post used to
   * default to the individual instead, so the same employer one tab apart
   * produced a posting their teammates could not manage and their company's
   * suspension could not take off the board, and nothing on screen said so.
   *
   * "As an individual" is a real choice only in quick post, where the control
   * offers it. The full builder is the company surface and does not, so there
   * the pick resolves to a company. A picked company that is no longer
   * postable falls back to the first that is.
   *
   * With one company there is no choice to make in the full builder and the
   * control merely states which; the picker earns its place from two.
   */
  const effectiveCompanyId = useMemo(() => {
    if (!hasCompany) return "";
    if (postAsChoice === "" && builderMode === "lite") return "";
    const picked = postableCompanies.find(
      (company) => company._id === postAsChoice,
    );
    return (picked ?? postableCompanies[0])._id;
  }, [hasCompany, postAsChoice, builderMode, postableCompanies]);

  const steps = builderMode === "lite" ? LITE_STEPS : WIZARD_STEPS;
  const totalSteps = steps.length;
  const draftId = searchParams.get("draftId");

  // Switch between quick-post and the full builder. Form data is a superset, so
  // nothing is lost either way; we just reset to the first step.
  //
  // The guard is not only belt-and-braces for a disabled button: the toggle is
  // hidden below the sm breakpoint, and the quick-post panel offers its own
  // way in, so "full" can be asked for from more than one place.
  const switchMode = useCallback(
    (next: "full" | "lite") => {
      if (next === "full" && !hasCompany) return;
      // The owner on screen carries across the switch. The full builder has
      // no individual option, so entering it sets an individual pick aside,
      // and the company it shows in its place is what quick post shows on the
      // way back. Posting personally is then a choice made again in quick
      // post, in view of the note under the control, never one inherited from
      // a screen that no longer shows it.
      if (next === "full") {
        setPostAsChoice((prev) => (prev === "" ? null : prev));
      }
      setModeRequest(next);
      setCurrentStep(1);
      setErrors({});
    },
    [hasCompany],
  );

  // Pin the header just below the sticky dashboard navbar, and the stepper just
  // below the header — measured at runtime so the offsets stay correct whatever
  // the navbar/header heights are (responsive text, wrapping, or accessibility
  // text-scaling), instead of relying on a brittle magic number.
  const headerRef = useRef<HTMLDivElement>(null);
  const [stickyTops, setStickyTops] = useState({ header: 64, rail: 140 });
  useEffect(() => {
    const nav = document.querySelector("nav.sticky") as HTMLElement | null;
    const measure = () => {
      const navH = nav?.offsetHeight ?? 64;
      const headerH = headerRef.current?.offsetHeight ?? 76;
      setStickyTops({ header: navH, rail: navH + headerH });
    };
    measure();
    // ResizeObserver catches font-load, wrapping and text-scaling changes that
    // a plain resize listener would miss.
    const ro = new ResizeObserver(measure);
    if (nav) ro.observe(nav);
    if (headerRef.current) ro.observe(headerRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [builderMode, currentStep]);

  // Straight column reads. This used to reverse-engineer the form state by
  // scanning tags/qualifications/responsibilities against the dropdown option
  // lists — guesswork that misfiled values whenever two lists shared a slug.
  const mapJobToFormData = useCallback(
    (job: PostedJobDetail): JobFormData => withVolunteerPayRule({
      job_title: job.role || "",
      job_category: job.job_category ?? "",
      job_type: job.job_type ?? "",
      work_arrangement: job.work_arrangement ?? "",
      description: job.description || "",
      responsibilities: (job.responsibilities ?? []).join("\n"),
      requirements: (job.qualifications ?? []).join("\n"),
      experience_level: job.experience_level ?? "",
      skills: job.skills ?? "",
      physical_demands: job.physical_demands ?? "",
      // An unstated figure is absent in storage, so it comes back as an empty
      // box rather than as a claim the job pays nothing. The wizard keeps two
      // separate inputs; the server folds them into one object on save.
      salary_min: job.compensation?.min ? String(job.compensation.min) : "",
      salary_max: job.compensation?.max ? String(job.compensation.max) : "",
      payment_type: job.compensation?.basis ?? "",
      currency: job.compensation?.currency ?? "CAD",
      city: job.city ?? "",
      state_province: job.state_province ?? "",
      country: job.country ?? "Canada",
      work_schedule: job.work_schedule ?? "",
      min_qualification: job.min_qualification ?? "",
      security_clearance: job.security_clearance ?? "",
      requires_drivers_license: job.requires_drivers_license ?? false,
      visa_sponsorship: job.visa_sponsorship ?? false,
      veteran_friendly: job.veteran_friendly ?? false,
      accommodations_offered: job.accommodations_offered ?? false,
      physically_accessible: job.physically_accessible ?? false,
      open_to_returners: job.open_to_returners ?? false,
      languages: job.languages ?? [],
      benefits: job.benefits ?? [],
      certifications: (job.certifications ?? []).join(", "),
      openings: job.openings ? String(job.openings) : "",
      // The API ships these as ISO datetimes now that they are real dates;
      // <input type="date"> only accepts the calendar part.
      application_deadline: toDateInputValue(job.application_deadline),
      start_date: toDateInputValue(job.start_date),
      screening_questions: job.screening_questions ?? [],
      faqs: job.faqs ?? [],
      hiring_stages: job.hiring_stages ?? [],
    }),
    [],
  );

  React.useEffect(() => {
    if (!draftId) return;

    let active = true;
    setIsDraftLoading(true);

    void getMyPosting(draftId)
      .then((job) => {
        if (!active) return;
        setEditingJobId(job._id);
        setFormData(mapJobToFormData(job));
      })
      .catch((err) => {
        if (!active) return;
        // Invalid draft ID - remove it from URL and proceed with new job creation
        console.warn("Invalid draft ID, proceeding with new job creation:", err);
        const url = new URL(window.location.href);
        url.searchParams.delete("draftId");
        window.history.replaceState({}, "", url.toString());
        // Don't show error toast - just silently proceed with new creation
      })
      .finally(() => {
        if (active) setIsDraftLoading(false);
      });

    return () => {
      active = false;
    };
  }, [draftId, mapJobToFormData]);

  const handleFieldChange = useCallback(
    (field: keyof JobFormData, value: string) => {
      setFormData((prev) => applyFieldChange(prev, field, value));
      // An edit settles the error on its own field. Choosing the volunteer
      // payment type settles the salary error as well: the boxes it was
      // raised against have just been emptied and switched off, and an
      // unpaid role owes no figure.
      const settled: string[] =
        field === "payment_type" && value === "volunteer"
          ? [field, "salary_min"]
          : [field];
      if (settled.some((key) => errors[key])) {
        setErrors((prev) => {
          const next = { ...prev };
          settled.forEach((key) => delete next[key]);
          return next;
        });
      }
    },
    [errors],
  );

  // Generic setter for the non-string fields — booleans and multi-selects.
  const setField = useCallback(
    <K extends keyof JobFormData>(field: K, value: JobFormData[K]) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  // Toggle a value in a multi-select array field (languages, benefits).
  const toggleInArray = useCallback(
    (field: "languages" | "benefits", value: string) => {
      setFormData((prev) => {
        const current = prev[field];
        const next = current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value];
        return { ...prev, [field]: next };
      });
    },
    [],
  );

  /**
   * A failed validation used to render red text and nothing else — no
   * announcement, no focus move — so keyboard and screen-reader users heard
   * silence when Continue refused to advance. The toast region is aria-live,
   * and focus lands on the first field that needs attention (every field's
   * id matches its error key).
   */
  const announceErrors = useCallback(
    (newErrors: FormErrors) => {
      const failed = Object.keys(newErrors);
      if (failed.length === 0) return;
      showToast({
        type: "error",
        title: t("toasts.checkFields"),
        description: Object.values(newErrors)[0],
      });
      focusField(failed[0]);
    },
    [showToast, t],
  );

  /**
   * A field the server refused, waiting for its step to be on screen.
   *
   * Publish is pressed on the last step, and the refused field is drawn on
   * an earlier one, so it cannot be focused in the handler that learns of the
   * refusal: it is not in the document yet. The button that had focus is gone
   * the moment the step changes, which left a keyboard user on nothing at
   * all. Focus moves once the step holding the field has rendered: marking
   * the field and changing the step both draw again, and this runs after.
   */
  const refusedField = useRef<MarkedField | null>(null);
  useEffect(() => {
    if (!refusedField.current) return;
    focusField(refusedField.current);
    refusedField.current = null;
  }, [errors, currentStep]);

  // Which fields a step owes, and what each one says when it is missing, is
  // decided in ./jobForm. This only puts the answer on screen.
  const validateStep = useCallback((): boolean => {
    const newErrors = stepProblems(
      builderMode,
      currentStep,
      formData,
      tProblems,
    );
    setErrors(newErrors);
    announceErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [builderMode, currentStep, formData, announceErrors, tProblems]);

  /**
   * A save the server refused, said in the server's own words.
   *
   * A validation refusal arrives as "Validation failed" plus a reason per
   * field, and only the first half used to reach the toast, so the employer
   * was told that something was wrong and never what. The reason is what is
   * shown now. Where it names a field this form can mark, the field is marked
   * and its step opened: Publish is pressed on the last step, where the field
   * is not drawn, and "check the highlighted fields" is no help to someone
   * who cannot see one.
   */
  const reportSaveFailure = useCallback(
    (err: unknown, title: string, fallback: string) => {
      const refused = err instanceof ApiError ? err.fieldErrors : [];
      const marked = serverFieldProblems(refused);
      const [firstMarked] = Object.keys(marked) as MarkedField[];
      if (firstMarked) {
        setErrors(marked);
        setCurrentStep(FIELD_STEP[builderMode][firstMarked]);
        refusedField.current = firstMarked;
      }
      showToast({
        type: "error",
        title,
        description:
          (firstMarked && marked[firstMarked]) ||
          refused[0]?.message ||
          (err instanceof EmptyResponseError
            ? tErrors(err.code)
            : err instanceof Error
              ? err.message
              : fallback),
      });
    },
    [builderMode, showToast, tErrors],
  );

  const handleContinue = useCallback(() => {
    if (!validateStep()) return;

    if (currentStep < totalSteps) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentStep, totalSteps, validateStep]);

  const handleBack = useCallback(() => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentStep]);

  // Jump straight to an already-completed step from the stepper. Only backward
  // jumps are allowed, so we never skip a step's validation on the way forward.
  const goToStep = useCallback(
    (step: number) => {
      if (step < currentStep) {
        setCurrentStep(step);
        setErrors({});
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [currentStep],
  );

  // Typed against the wire contract. The old payload also sent tags,
  // qualifications, responsibilities, salary_range and a draft_payload blob —
  // all silently stripped by the backend validator; the flat fields below are
  // what actually crosses, now as vocabulary-checked columns.
  const listForSave = useCallback(
    <T,>(list: T[] | undefined) => listForUpdate(list, Boolean(editingJobId)),
    [editingJobId],
  );

  const buildPayload = useCallback(
    (status: "draft" | "published"): CreateJobInput => ({
      role: formData.job_title,
      description: formData.description,
      responsibilities: listForSave(linesToList(formData.responsibilities)),
      qualifications: listForSave(linesToList(formData.requirements)),
      skills: formData.skills,
      experience_level: asVocab(
        EXPERIENCE_LEVEL_VALUES,
        formData.experience_level,
      ),
      physical_demands: asVocab(
        PHYSICAL_DEMAND_VALUES,
        formData.physical_demands,
      ),
      salary_min: formData.salary_min,
      salary_max: formData.salary_max,
      payment_type: asVocab(PAYMENT_TYPE_VALUES, formData.payment_type),
      city: formData.city,
      state_province: formData.state_province || undefined,
      country: formData.country,
      work_schedule: asVocab(WORK_SCHEDULE_VALUES, formData.work_schedule),
      work_arrangement: asVocab(
        WORK_ARRANGEMENT_VALUES,
        formData.work_arrangement,
      ),
      job_type: asVocab(JOB_TYPE_VALUES, formData.job_type),
      job_category: asVocab(INDUSTRIES, formData.job_category),
      // Phase-1 job-builder fields.
      currency: asVocab(CURRENCY_VALUES, formData.currency),
      min_qualification: asVocab(
        MIN_QUALIFICATION_VALUES,
        formData.min_qualification,
      ),
      security_clearance: asVocab(
        SECURITY_CLEARANCE_VALUES,
        formData.security_clearance,
      ),
      requires_drivers_license: formData.requires_drivers_license,
      visa_sponsorship: formData.visa_sponsorship,
      veteran_friendly: formData.veteran_friendly,
      accommodations_offered: formData.accommodations_offered,
      physically_accessible: formData.physically_accessible,
      open_to_returners: formData.open_to_returners,
      languages: formData.languages.filter((l): l is (typeof LANGUAGE_VALUES)[number] =>
        (LANGUAGE_VALUES as readonly string[]).includes(l),
      ),
      benefits: formData.benefits.filter((b): b is (typeof BENEFIT_VALUES)[number] =>
        (BENEFIT_VALUES as readonly string[]).includes(b),
      ),
      certifications: formData.certifications
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
      openings: formData.openings ? Number(formData.openings) : undefined,
      // Sent verbatim, empty string and all. `|| undefined` here dropped the
      // key from the JSON body, and the server reads an absent key as "leave
      // this column alone" — so clearing the date and saving looked like it
      // worked and changed nothing. An empty string is the removal.
      application_deadline: formData.application_deadline,
      start_date: formData.start_date,
      // Phase-2 fields, cleaned: drop blank rows and trim, so an empty editor
      // row never reaches the server (which would reject it) or a listing.
      screening_questions: listForSave(
        cleanScreeningQuestions(formData.screening_questions),
      ),
      faqs: listForSave(cleanFaqs(formData.faqs)),
      hiring_stages: listForSave(cleanStages(formData.hiring_stages)),
      status,
      // Empty means posting as the individual employer.
      company_id: effectiveCompanyId || undefined,
    }),
    [formData, effectiveCompanyId, listForSave],
  );

  const handleSaveDraft = useCallback(async () => {
    if (!formData.job_title.trim()) {
      setErrors((prev) => ({
        ...prev,
        job_title: tProblems("titleRequiredForDraft"),
      }));
      setCurrentStep(1);
      return;
    }

    setIsSaving(true);
    try {
      if (editingJobId) {
        await updatePosting(editingJobId, buildPayload("draft"));
        showToast({
          type: "success",
          title: t("toasts.draftUpdated"),
          description: t("toasts.draftUpdatedBody"),
        });
      } else {
        const newJob = await createPosting(buildPayload("draft"));
        // Set the editing ID so subsequent saves update instead of creating new drafts
        setEditingJobId(newJob._id);
        // Update URL to include draftId
        const url = new URL(window.location.href);
        url.searchParams.set("draftId", newJob._id);
        window.history.replaceState({}, "", url.toString());
        showToast({
          type: "success",
          title: t("toasts.draftSaved"),
          description: t("toasts.draftSavedBody"),
        });
      }
      await mutate("employer-jobs-dashboard");
      await mutate("employer-jobs-manage");
      await mutate("employer-jobs-drafts");
    } catch (err) {
      reportSaveFailure(
        err,
        t("toasts.draftFailed"),
        t("toasts.draftFailedBody"),
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    buildPayload,
    editingJobId,
    formData.job_title,
    reportSaveFailure,
    showToast,
    t,
    tProblems,
  ]);

  const handlePublish = useCallback(async () => {
    if (!validateStep()) return;

    setIsSaving(true);
    try {
      const saved = editingJobId
        ? await updatePosting(editingJobId, buildPayload("published"))
        : await createPosting(buildPayload("published"));
      await mutate("employer-jobs-dashboard");
      await mutate("employer-jobs-manage");
      await mutate("employer-jobs-drafts");
      // New jobs (and content edits to live ones) sit in the moderation queue
      // before they appear on the board — say so, don't claim "live". An
      // approved job can also be held (company suspended): approved ≠ live.
      // Any hold means the listing is not on the board, whatever the verdict
      // says — claiming "live" while an expiry or suspension hold is set
      // tells the employer the save worked when the job is still invisible.
      if (
        saved.moderation_status === "approved" &&
        (saved.unpublished_reason ?? "none") === "none"
      ) {
        showToast({
          type: "success",
          title: t("toasts.updated"),
          description: t("toasts.updatedBody"),
        });
      } else if (saved.moderation_status === "approved") {
        showToast({
          type: "success",
          title: t("toasts.updated"),
          description: t("toasts.updatedOnHoldBody"),
        });
      } else {
        showToast({
          type: "success",
          title: t("toasts.submitted"),
          description: t("toasts.submittedBody"),
        });
      }
      router.push("/dashboard/postings");
    } catch (err) {
      reportSaveFailure(
        err,
        t("toasts.publishFailed"),
        t("toasts.publishFailedBody"),
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    buildPayload,
    editingJobId,
    reportSaveFailure,
    router,
    showToast,
    t,
    validateStep,
  ]);

  // ─── Render Current Step ─────────────────────────────────────────────────

  const renderStep = () => {
    // Lite quick-post: one Essentials step, then the shared Preview.
    if (builderMode === "lite") {
      return currentStep === 1 ? (
        <StepEssentials
          formData={formData}
          errors={errors}
          onChange={handleFieldChange}
        />
      ) : (
        <StepReview formData={formData} />
      );
    }

    switch (currentStep) {
      case 1:
        return (
          <StepJobDetails
            formData={formData}
            errors={errors}
            onChange={handleFieldChange}
          />
        );
      case 2:
        return (
          <StepDescription
            formData={formData}
            errors={errors}
            onChange={handleFieldChange}
          />
        );
      case 3:
        return (
          <StepRequirements
            formData={formData}
            errors={errors}
            onChange={handleFieldChange}
            onSet={setField}
            onToggle={toggleInArray}
          />
        );
      case 4:
        return (
          <StepSalaryLocation
            formData={formData}
            errors={errors}
            onChange={handleFieldChange}
            onToggle={toggleInArray}
          />
        );
      case 5:
        return (
          <StepHiring
            questions={formData.screening_questions}
            faqs={formData.faqs}
            stages={formData.hiring_stages}
            setQuestions={(q) => setField("screening_questions", q)}
            setFaqs={(f) => setField("faqs", f)}
            setStages={(s) => setField("hiring_stages", s)}
          />
        );
      case 6:
        return <StepReview formData={formData} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto px-6 py-8 max-w-full lg:max-w-6xl xl:max-w-7xl">
        {/* Header */}
        {/* Header — pinned below the sticky dashboard navbar so the title, step
            counter and mode toggle stay visible while only the form scrolls.
            The top offset is measured (stickyTops.header); sticky only on lg+,
            on mobile it scrolls normally (top is ignored while static). */}
        <div
          ref={headerRef}
          style={{ top: stickyTops.header }}
          className="flex items-center justify-between mb-8 lg:mb-0 lg:sticky lg:z-30 lg:-mx-6 lg:px-6 lg:pt-2 lg:pb-8 lg:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-50 text-primary rounded-full flex items-center justify-center">
              <HiOutlineBriefcase className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl md:text-4xl font-bold text-gray-900">
                {editingJobId ? t("editHeading") : t("postHeading")}
              </h1>
              <p className="text-sm text-gray-600">
                {modeResolved
                  ? t("stepOf", { step: currentStep, total: totalSteps })
                  : "\u00a0"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {/* Quick-post ⇄ full builder. Data is shared, so switching is safe. */}
            {!editingJobId && (
              <div
                role="group"
                aria-label={t("modeAriaLabel")}
                className="hidden sm:inline-flex rounded-lg border border-gray-200 bg-white p-1"
              >
                {(
                  [
                    ["lite", "quickPost"],
                    ["full", "fullBuilder"],
                  ] as const
                ).map(([mode, labelKey]) => {
                  // Disabled rather than hidden: an employer who can't reach
                  // the full builder should still see that it exists, and
                  // the panel below the toggle says how to unlock it.
                  const locked = mode === "full" && !hasCompany;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => switchMode(mode)}
                      aria-pressed={builderMode === mode}
                      disabled={locked}
                      title={locked ? t("lockedTitle") : undefined}
                      className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                        builderMode === mode
                          ? "bg-primary text-white"
                          : locked
                            ? "cursor-not-allowed text-gray-300"
                            : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      {t(labelKey)}
                    </button>
                  );
                })}
              </div>
            )}
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-700 transition-colors"
            >
              <HiOutlineArrowLeft className="w-4 h-4" />
              <span className="hidden md:inline">{t("backToDashboard")}</span>
            </Link>
          </div>
        </div>

        {/* Which mode the wizard is in depends on whether this account
            holds a Company Page, and that answer arrives over the network.
            Rendering the six-step builder first and snapping to two steps a
            moment later is worse than a short wait, so the wizard waits for
            the answer. Editing skips the wait: the posting exists already. */}
        {!modeResolved ? (
          <div className={`${PANEL_SURFACE} p-6 text-sm text-gray-600`}>
            {t("checkingCompany")}
          </div>
        ) : (
          <>
          {/* Two-column layout: vertical stepper rail + form content */}
          <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
            {/* Left rail — vertical stepper. Sticky on the grid item itself with
                self-start (the reliable grid pattern), pinned just below the
                sticky header (measured stickyTops.rail) so the steps stay put
                while only the form scrolls. */}
            <div
              style={{ top: stickyTops.rail }}
              className="mb-8 lg:mb-0 lg:sticky lg:self-start"
            >
              <VerticalStepper
                steps={steps.map((step) => ({
                  number: step.number,
                  label: t(`stepNames.${step.key}`),
                }))}
                currentStep={currentStep}
                onStepClick={goToStep}
              />
            </div>

            {/* Right column — step content + actions */}
            <div>
          {/* Quick post's own account of the full builder — and, when the
              builder is out of reach, of why and what to do about it. Three
              distinct states, because "create a company" is wrong advice for
              someone who created one yesterday and is waiting on review, and
              "switch to the full builder" is a dead end for someone who has no
              company at all. Nothing is claimed until the company list has
              actually arrived. */}
          {builderMode === "lite" && companyGateResolved && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-red-50 p-4">
              <HiOutlineBriefcase className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div className="text-sm text-gray-700">
                {hasCompany ? (
                  <>
                    <span className="font-semibold">
                      {t("upsell.title")}
                    </span>{" "}
                    {t("upsell.body")}{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("full")}
                      className="font-semibold text-primary underline underline-offset-2 hover:text-primary-hover"
                    >
                      {t("upsell.switch")}
                    </button>
                  </>
                ) : pendingCompany ? (
                  <>
                    <span className="font-semibold">
                      {t("pending.title", { name: pendingCompany.name })}
                    </span>{" "}
                    {t("pending.body")}{" "}
                    {t(editingJobId ? "pending.editing" : "pending.posting")}{" "}
                    <Link
                      href="/dashboard/companies"
                      className="font-semibold text-primary underline underline-offset-2 hover:text-primary-hover"
                    >
                      {t("pending.check")}
                    </Link>
                  </>
                ) : (
                  <>
                    <span className="font-semibold">
                      {t("noCompany.title")}
                    </span>{" "}
                    {t("noCompany.body")}{" "}
                    {t.rich("noCompany.unlock", {
                      link: (chunks) => (
                        <Link
                          href="/dashboard/companies/apply"
                          className="font-semibold text-primary underline underline-offset-2 hover:text-primary-hover"
                        >
                          {chunks}
                        </Link>
                      ),
                    })}{" "}
                    {t(
                      editingJobId ? "noCompany.editing" : "noCompany.posting",
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Step Content */}
          <div className={`${PANEL_SURFACE} p-6 md:p-8 mb-6`}>
            {/* Who the posting belongs to.
                Hidden while editing, because ownership is fixed once a posting
                exists: updateJobSchema doesn't accept company_id, so the control
                was offering a choice the server discards.
                In the full builder the individual option is gone, because
                that mode is the company surface, so with one company this
                states which, and with several it picks. Quick post keeps the
                full choice for anyone who wants to post personally, and opens
                on the company like the full builder does. The note under the
                control says who will own the posting in either mode. */}
            {!editingJobId && postableCompanies.length > 0 && (
              <div className="mb-6 pb-6 border-b border-gray-100">
                <SelectField
                  id="post_as"
                  label={t("postAs")}
                  value={effectiveCompanyId}
                  onChange={setPostAsChoice}
                  placeholder={
                    builderMode === "full"
                      ? t("selectCompany")
                      : t("individual", {
                          name: userProfile?.full_name || t("myself"),
                        })
                  }
                  options={[
                    ...(builderMode === "full"
                      ? []
                      : [
                          {
                            value: "",
                            label: t("individual", {
                              name: userProfile?.full_name || t("myself"),
                            }),
                          },
                        ]),
                    ...postableCompanies.map((company) => ({
                      value: company._id,
                      label: company.name,
                    })),
                  ]}
                  helperText={
                    effectiveCompanyId
                      ? t("companyOwned")
                      : t("personalOwned")
                  }
                />
              </div>
            )}

            {isDraftLoading ? (
              <div className="text-sm text-gray-600">{t("loadingDraft")}</div>
            ) : (
              renderStep()
            )}
          </div>

          {/* Action Buttons. Free to wrap: three French labels are wider
              than a phone, and the pair keeps to the right on its own line. */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <HiOutlineClipboardDocument className="w-4 h-4 shrink-0" />
              {t("saveDraft")}
            </button>

            <div className="flex flex-wrap items-center justify-end gap-3 ml-auto">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <HiOutlineArrowLeft className="w-4 h-4 shrink-0" />
                  {t("back")}
                </button>
              )}

              {currentStep < totalSteps ? (
                <button
                  type="button"
                  onClick={handleContinue}
                  className="inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors"
                >
                  {t("continue")}
                  <HiOutlineArrowRight className="w-4 h-4 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-50"
                >
                  {isSaving ? t("publishing") : t("publish")}
                  {!isSaving && (
                    <HiOutlineArrowRight className="w-4 h-4 shrink-0" />
                  )}
                </button>
              )}
            </div>
          </div>
            </div>
          </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CreateJobPosting;
