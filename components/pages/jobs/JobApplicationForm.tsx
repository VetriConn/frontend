"use client";
import React, {
  useState,
  useCallback,
  useRef,
  useMemo,
  useEffect,
} from "react";
import Link from "next/link";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  HiOutlineMapPin,
  HiOutlineClock,
  HiOutlineBriefcase,
  HiOutlineArrowUpTray,
  HiOutlineDocumentText,
  HiOutlineXMark,
  HiOutlineExclamationCircle,
  HiOutlineCalendarDays,
  HiOutlineBookmark,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import { HiOutlinePaperAirplane } from "react-icons/hi2";
import { DayPicker, type DayPickerLocale } from "react-day-picker";
import { enCA } from "react-day-picker/locale/en-CA";
import { frCA } from "react-day-picker/locale/fr-CA";
import "react-day-picker/style.css";
import { format as formatCalendarDate, parse } from "date-fns";
import type { Locale } from "@/i18n/routing";
import { Job } from "@/types/job";
import { submitJobApplication } from "@/lib/api";
import { ApiError, isApiStatus } from "@/lib/api/client";
import {
  getApplicationDraft,
  saveApplicationDraft,
} from "@/lib/applicationDrafts";
import { useToaster } from "@/components/ui/Toaster";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { PhoneField } from "@/components/ui/PhoneField.lazy";
import {
  ScreeningQuestionField,
  screeningAnswerLabel,
} from "./ScreeningQuestionField";
import {
  ApplicationReview,
  type ReviewGroup,
} from "./ApplicationReview";
import { RequiredMark } from "@/components/ui/RequiredMark";
import { FIELD_LABEL } from "@/components/ui/fieldStyles";

import { localizedFieldLabel } from "@/lib/job-fields";
import { localizedCalendarDay, localizedDay } from "@/lib/date-utils";
import { addSkill } from "@/lib/application-skills";
import {
  prefillFromProfile,
  storedResumes,
  type PrefillProfile,
} from "@/lib/application-prefill";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

/** Contact details, plus the two facts the experience opener is built from. */
type CanonicalUserProfile = PrefillProfile;

interface JobApplicationFormProps {
  job: Job;
  userProfile?: CanonicalUserProfile | null;
}

/*
  Every word on this form that Vetriconn wrote comes from the message
  catalogues, in the reader's language: the JobApplyForm namespace for the
  form's own copy and JobFields for the job type on the summary card. The
  job title, the company, the employer's skills and questions and whatever
  the applicant types stay exactly as written, and so does a sentence the API
  answers with.

  The hooks need NextIntlClientProvider above them. components/layout/RootShell
  mounts it for both root layouts, and this component is rendered from one
  place, app/[locale]/jobs/[id]/apply. A test that renders it has to bring the
  provider itself, with test-utils/renderWithIntl.
*/

// Fallback pool for listings that state no skills of their own. When the
// posting lists skills, THOSE are the chips - picking from a generic list
// unrelated to the job told the employer nothing.
//
// `sent` is what an application carries and what a draft stores, and it is
// the English name whichever language the form is read in: an employer reads
// applications on an English dashboard, and a skill picked in French has to
// be the same skill there. `key` is where the chip's name is filed under
// JobApplyForm.fallbackSkills, which is what the applicant reads.
const FALLBACK_SKILLS = [
  { sent: "Customer Service", key: "customerService" },
  { sent: "Phone Communication", key: "phoneCommunication" },
  { sent: "Problem Solving", key: "problemSolving" },
  { sent: "Data Entry", key: "dataEntry" },
  { sent: "Microsoft Office", key: "microsoftOffice" },
  { sent: "Team Collaboration", key: "teamCollaboration" },
  { sent: "Leadership", key: "leadership" },
  { sent: "Project Management", key: "projectManagement" },
  { sent: "Time Management", key: "timeManagement" },
  { sent: "Technical Writing", key: "technicalWriting" },
  { sent: "Public Speaking", key: "publicSpeaking" },
  { sent: "Analytical Thinking", key: "analyticalThinking" },
] as const;

/** The job's own stated skills, split from its free-text field. */
function jobSkillPool(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[\n,;]+/)
    .map((v) => v.trim())
    .filter(Boolean);
}

// The two preference dropdowns. The codes are what an application stores;
// each one's name is in the catalogue under the same code, in
// JobApplyForm.schedule and JobApplyForm.workLocation.
const SCHEDULE_CODES = [
  "full-time",
  "part-time",
  "flexible",
  "shift-work",
  "weekdays",
  "weekends",
] as const;

const WORK_LOCATION_CODES = [
  "on-site",
  "remote",
  "hybrid",
  "no-preference",
] as const;

/**
 * The calendar in the reader's language: month and weekday names, and the
 * words its buttons are read out with. English was the library's default,
 * whatever the page was in.
 */
const CALENDAR_LOCALES: Record<Locale, DayPickerLocale> = {
  en: enCA,
  fr: frCA,
};

/**
 * What the API answers an application, or a draft of one, to a job the
 * person has already applied to. Nothing else on either route answers 409.
 */
const ALREADY_APPLIED_STATUS = 409;

/**
 * The answers the API refuses a draft with for good, which are the ones an
 * application to the same job would get: a listing that is applied to on
 * another site (400), the person's own posting (403), a job that is gone
 * (404), and an application already sent (409). Saving again cannot change
 * any of them, so the person is shown the server's sentence and not told to
 * try again.
 */
const DRAFT_REFUSED_FOR_GOOD = [400, 403, 404, ALREADY_APPLIED_STATUS];

/** Suggested length, shown as a counter. Not a limit. */
const COVER_LETTER_SUGGESTED = 500;
/** The actual cap, matching the column's maxlength on the server. */
const COVER_LETTER_MAX = 5000;

/** A stored option value as the reader saw it, not as we store it. */
function labelFor(
  options: { value: string; label: string }[],
  value: string,
): string {
  return options.find((o) => o.value === value && o.value !== "")?.label ?? "";
}

const ACCEPTED_FILE_TYPES = [".pdf", ".doc", ".docx"];
/** The largest resume the form takes. The dropzone and the refusal print it. */
const MAX_RESUME_MEGABYTES = 5;
const MAX_FILE_SIZE = MAX_RESUME_MEGABYTES * 1024 * 1024;

interface FormData {
  fullName: string;
  email: string;
  phone: string;
  relevantExperience: string;
  /** Why this role. Separate from experience, which is what they have done. */
  coverLetter: string;
  portfolioUrl: string;
  personalWebsite: string;
  selectedSkills: string[];
  earliestStartDate: string;
  preferredSchedule: string;
  workLocationPreference: string;
  resume: File | null;
  resumeDocumentId: string;
  additionalInfo: string;
  // Phase-2 screening answers, keyed by the job's question id.
  screeningAnswers: Record<string, string[]>;
}

export default function JobApplicationForm({
  job,
  userProfile,
}: JobApplicationFormProps) {
  // The form's own copy, then the names of the job vocabularies. This form
  // is rendered from one place, app/[locale]/jobs/[id]/apply, under the
  // provider RootShell mounts.
  const t = useTranslations("JobApplyForm");
  const tField = useTranslations("JobFields");
  // Numbers and dates as the reader's language writes them.
  const format = useFormatter();
  const { showToast } = useToaster();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  /**
   * Set once the API has said this person already applied to this job. The
   * page does not ask before drawing the form, so the form learns it from
   * the first refusal, of a submission or of a draft. From then on a draft
   * has nothing to be a draft of, and the button that saves one goes.
   */
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    fullName: userProfile?.full_name || "",
    email: userProfile?.email || "",
    phone: userProfile?.phone_number || "",
    relevantExperience: "",
    coverLetter: "",
    portfolioUrl: "",
    personalWebsite: "",
    selectedSkills: [],
    earliestStartDate: "",
    preferredSchedule: "",
    workLocationPreference: "",
    resume: null,
    /** A document already on the profile, chosen instead of uploading. */
    resumeDocumentId: "",
    additionalInfo: "",
    screeningAnswers: {},
  });

  // Restore draft from backend on mount
  useEffect(() => {
    let cancelled = false;
    async function loadDraft() {
      try {
        const draft = await getApplicationDraft(job.id);
        if (draft && !cancelled) {
          setFormData((prev) => ({
            ...prev,
            relevantExperience: draft.relevantExperience || prev.relevantExperience,
            // Only picks still in the rendered pool: the employer may have
            // edited the listing's skills since the draft was saved, and an
            // invisible, un-deselectable pick must not ride into the
            // submission.
            // Everything saved is kept. This used to drop anything outside
            // the rendered pool, which was right when the pool was the only
            // source — and would now silently delete the skills the
            // applicant typed themselves, between saving and coming back.
            selectedSkills: draft.selectedSkills || prev.selectedSkills,
            earliestStartDate: draft.earliestStartDate || prev.earliestStartDate,
            preferredSchedule: draft.preferredSchedule || prev.preferredSchedule,
            workLocationPreference:
              draft.workLocationPreference || prev.workLocationPreference,
            additionalInfo: draft.additionalInfo || prev.additionalInfo,
            // The cover letter is the longest thing a person writes here, and
            // "Save and Finish Later" used to drop it along with the links.
            coverLetter: draft.coverLetter || prev.coverLetter,
            portfolioUrl: draft.portfolioUrl || prev.portfolioUrl,
            personalWebsite: draft.personalWebsite || prev.personalWebsite,
            // Only when no file has been picked in the meantime: a file and a
            // saved resume are one choice, and the file wins.
            resumeDocumentId: prev.resume
              ? prev.resumeDocumentId
              : draft.resumeDocumentId || prev.resumeDocumentId,
            screeningAnswers: draft.screeningAnswers ?? prev.screeningAnswers,
          }));
        }
      } catch (err) {
        console.error("Failed to load draft:", err);
      }
    }
    loadDraft();
    return () => { cancelled = true; };
  }, [job.id]);

  /**
   * Fill from the profile when it ARRIVES, not only when the form mounts.
   * The rule itself lives in lib/application-prefill so it can be tested.
   */
  useEffect(() => {
    if (!userProfile) return;
    setFormData((prev) => ({
      ...prev,
      ...prefillFromProfile(t, prev, userProfile),
    }));
  }, [userProfile, t]);

  // Track which fields were pre-filled
  const preFilled = useMemo(
    () => ({
      fullName: !!userProfile?.full_name,
      email: !!userProfile?.email,
      phone: !!userProfile?.phone_number,
    }),
    [userProfile],
  );

  // ── Screening questions ───────────────────────────────────
  const screeningQuestions = useMemo(
    () => job.screening_questions ?? [],
    [job.screening_questions],
  );

  const setScreeningAnswer = (questionId: string, values: string[]) => {
    setFormData((prev) => ({
      ...prev,
      screeningAnswers: { ...prev.screeningAnswers, [questionId]: values },
    }));
  };

  const requiredScreeningMissing = useMemo(
    () =>
      screeningQuestions.some(
        (q) =>
          q.required &&
          !(formData.screeningAnswers[q.id] ?? []).some((v) => v.trim()),
      ),
    [screeningQuestions, formData.screeningAnswers],
  );

  /**
   * The sections this form has, derived once.
   *
   * Everything about a section used to be written down by hand in three
   * separate places that had to be kept in agreement: the numeral on the
   * card, an entry in a fixed six-element `sectionComplete` array, and the
   * review list. Only one of the three shrank when a section was absent, so
   * they drifted, and the drift was visible on screen: an untouched form
   * reported "3 of 6 sections completed" above a page showing a single tick,
   * numbered 1, 2, 3, 4, 6.
   *
   * Three separate bugs summed to that 3. Screening scored a point for a
   * card that is NOT RENDERED when the job asks nothing. Additional
   * Information scored a point from a hardcoded `true`, while the card
   * itself was rendered with `complete={false}` three hundred lines away, so
   * the bar and the card disagreed about the same section. Only Personal
   * Information was honestly complete, from profile prefill.
   *
   * The previous fix caused this one. It found the bar reading "4 of 4" over
   * six cards and padded the array to six rather than deriving it, and the
   * two invented values are what padding required.
   *
   * So: one list. `counts` and being rendered are separate properties, which
   * is what lets Additional Information appear and be numbered without
   * inflating a denominator it can never satisfy.
   */
  const sections = useMemo(() => {
    const contactReady =
      formData.fullName.trim() !== "" &&
      formData.email.trim() !== "" &&
      // Not merely non-empty. Prefill can leave a bare calling code like
      // "+234" here, which passes a blank check and is not a phone number:
      // the form then ticked Personal Information over an unusable field.
      //
      // Counted by digits rather than with validatePhone, and the reason is
      // not the one you would guess. PhoneField.lazy does export a safe
      // validatePhone, so importing it would NOT drag libphonenumber into
      // the initial bundle.
      //
      // It is that the lazy validator is async-backed: until its chunk
      // lands it runs only a required-empty check and reports any non-empty
      // value as fine. Driving the progress bar off it would show "1 of 4"
      // on load and then drop to "0 of 4" when the chunk arrived, which is
      // precisely the kind of number-that-changes-by-itself this bar was
      // just fixed for. A digit count is synchronous and stable.
      //
      // It is a completeness test, not a validity test: the longest country
      // calling code is three digits, so anything at eight or more has a
      // national number attached. Real validation stays in the field.
      formData.phone.replace(/\D/g, "").length >= 8;
    const entries = [
      { id: "contact", counts: true, complete: contactReady },
      {
        id: "experience",
        counts: true,
        complete:
          formData.relevantExperience.trim() !== "" &&
          formData.selectedSkills.length > 0,
      },
      {
        id: "availability",
        counts: true,
        complete:
          formData.earliestStartDate !== "" &&
          formData.preferredSchedule !== "" &&
          formData.workLocationPreference !== "",
      },
      {
        id: "resume",
        counts: true,
        complete:
          formData.resume !== null || formData.resumeDocumentId !== "",
      },
      // Only exists when the employer asks something. Absent means absent:
      // not rendered, not numbered, and not in the denominator.
      ...(screeningQuestions.length > 0
        ? [
            {
              id: "screening",
              counts: true,
              complete: !requiredScreeningMissing,
            },
          ]
        : []),
      // Rendered and numbered, never counted. It is optional, so there is no
      // state in which it is outstanding work, and a term that is the same
      // for every application carries no information.
      { id: "extra", counts: false, complete: false },
    ];
    return entries.map((entry, index) => ({ ...entry, number: index + 1 }));
  }, [formData, screeningQuestions.length, requiredScreeningMissing]);

  /** The one section with this id. Ids are literals above, so it is present. */
  const section = (id: string) => sections.find((s) => s.id === id)!;

  const countedSections = sections.filter((s) => s.counts);
  const completedCount = countedSections.filter((s) => s.complete).length;

  /** Résumés already on the profile, offered instead of a fresh upload. */
  const profileResumes = useMemo(() => storedResumes(userProfile), [userProfile]);

  /** The employer's own skills, which are the chips whenever there are any. */
  const employerSkills = useMemo(() => jobSkillPool(job.skills), [job.skills]);
  const offersFallback = employerSkills.length === 0;

  /**
   * What the form offers to tick: the employer's list, else the fallback.
   * These are the values an application carries, not the chips' names.
   */
  const offeredSkills = useMemo(
    () =>
      offersFallback ? FALLBACK_SKILLS.map((skill) => skill.sent) : employerSkills,
    [offersFallback, employerSkills],
  );

  /**
   * A skill as the applicant reads it, on a chip and in the review.
   *
   * Only a fallback skill has a name that is ours to translate. The
   * employer's skills and the ones the applicant typed are their own words,
   * and so is anything that merely happens to match a fallback name while
   * the employer's list is the one on offer.
   */
  const skillName = useCallback(
    (skill: string): string => {
      if (!offersFallback) return skill;
      const fallback = FALLBACK_SKILLS.find((entry) => entry.sent === skill);
      return fallback ? t(`fallbackSkills.${fallback.key}`) : skill;
    },
    [offersFallback, t],
  );

  /** The dropdowns' rows, named in the reader's language. */
  const scheduleOptions = useMemo(
    () => [
      { value: "", label: t("noPreferenceSelected") },
      ...SCHEDULE_CODES.map((code) => ({
        value: code,
        label: t(`schedule.${code}`),
      })),
    ],
    [t],
  );
  const workLocationOptions = useMemo(
    () => [
      { value: "", label: t("noPreferenceSelected") },
      ...WORK_LOCATION_CODES.map((code) => ({
        value: code,
        label: t(`workLocation.${code}`),
      })),
    ],
    [t],
  );

  /**
   * The last look. Not a wizard step — the form stays one page filled in any
   * order, and this is a summary of it reached once at the end.
   */
  const [reviewing, setReviewing] = useState(false);

  const reviewGroups: ReviewGroup[] = useMemo(
    () => [
      {
        title: t("reviewContactTitle"),
        editTargetId: "section-contact",
        fields: [
          { label: t("reviewFullName"), value: formData.fullName },
          { label: t("reviewEmail"), value: formData.email },
          { label: t("reviewPhone"), value: formData.phone },
          { label: t("reviewWebsite"), value: formData.personalWebsite },
          { label: t("reviewPortfolio"), value: formData.portfolioUrl },
        ],
      },
      {
        title: t("reviewExperienceTitle"),
        editTargetId: "section-experience",
        fields: [
          {
            label: t("reviewExperience"),
            value: formData.relevantExperience,
          },
          { label: t("reviewCoverLetter"), value: formData.coverLetter },
          {
            label: t("reviewSkills"),
            // As the chips read, not as they are sent.
            value: formData.selectedSkills.map(skillName),
          },
        ],
      },
      {
        title: t("reviewAvailabilityTitle"),
        editTargetId: "section-availability",
        fields: [
          {
            label: t("reviewStartDate"),
            // The day as the date field above printed it. This row used to
            // show the stored form, "2027-01-05", which is no language's way
            // of writing a date.
            value: localizedCalendarDay(
              format.dateTime,
              formData.earliestStartDate,
            ),
          },
          {
            label: t("reviewSchedule"),
            value: labelFor(scheduleOptions, formData.preferredSchedule),
          },
          {
            label: t("reviewWorkLocation"),
            value: labelFor(
              workLocationOptions,
              formData.workLocationPreference,
            ),
          },
        ],
      },
      {
        title: t("reviewResumeTitle"),
        editTargetId: "section-resume",
        fields: [
          {
            label: t("reviewAttached"),
            value:
              formData.resume?.name ??
              profileResumes.find(
                (d) => String(d._id) === formData.resumeDocumentId,
              )?.name ??
              "",
          },
        ],
      },
      ...(screeningQuestions.length > 0
        ? [
            {
              title: t("reviewScreeningTitle"),
              editTargetId: "section-screening",
              fields: screeningQuestions.map((q) => ({
                label: q.question,
                // A yes or no answer is stored as a code and read back as a
                // word. Any other answer is the employer's own option.
                value: (formData.screeningAnswers[q.id] ?? []).map((answer) =>
                  screeningAnswerLabel(t, q, answer),
                ),
              })),
            },
          ]
        : []),
      {
        title: t("reviewExtraTitle"),
        editTargetId: "section-extra",
        fields: [{ label: t("reviewExtra"), value: formData.additionalInfo }],
      },
    ],
    [
      formData,
      profileResumes,
      screeningQuestions,
      t,
      format,
      skillName,
      scheduleOptions,
      workLocationOptions,
    ],
  );

  /** Back to the form, at the section they asked to change. */
  const handleEditSection = useCallback((targetId: string) => {
    setReviewing(false);
    // After the form is back in the tree.
    requestAnimationFrame(() => {
      document
        .getElementById(targetId)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);


  // The stored column, labelled; null renders nothing. The old tag scan here
  // defaulted to "Part-time" while the detail page's copy defaulted to
  // "Full-Time" — two invented answers for the same silent job.
  //
  // Named from the catalogue, as on the job page this form is reached from.
  // The English table used to answer here, so a French reader who had just
  // read "Temps plein" on the listing was shown "Full-time" on its form.
  const derivedJobType = localizedFieldLabel(tField, "jobType", job.job_type);


  // ── Handlers ──────────────────────────────────────────────

  const updateField = <K extends keyof FormData>(
    field: K,
    value: FormData[K],
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const [newSkill, setNewSkill] = useState("");

  /**
   * The rule lives in lib/application-skills so it can be tested.
   *
   * It compares what is sent. On the fallback list in French a chip reads
   * "Saisie de données" and sends "Data Entry", so typing the words on a chip
   * is first matched against the chips as they are drawn. Otherwise it would
   * become a second chip that reads the same as the first.
   */
  const addCustomSkill = () => {
    const typed = newSkill.trim().toLowerCase();
    const drawn = offeredSkills.find(
      (skill) => skillName(skill).toLowerCase() === typed,
    );
    setFormData((prev) => ({
      ...prev,
      selectedSkills: addSkill(
        prev.selectedSkills,
        offeredSkills,
        drawn ?? newSkill,
      ),
    }));
    setNewSkill("");
  };

  const toggleSkill = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedSkills: prev.selectedSkills.includes(skill)
        ? prev.selectedSkills.filter((s) => s !== skill)
        : [...prev.selectedSkills, skill],
    }));
  };


  // File handling
  const handleFile = useCallback(
    (file: File) => {
      const ext = "." + file.name.split(".").pop()?.toLowerCase();
      if (!ACCEPTED_FILE_TYPES.includes(ext)) {
        alert(t("resumeWrongType"));
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        alert(t("resumeTooLarge", { megabytes: MAX_RESUME_MEGABYTES }));
        return;
      }
      // One résumé goes with an application, so picking a file drops any
      // stored document that was chosen, and choosing one drops the file.
      setFormData((prev) => ({ ...prev, resume: file, resumeDocumentId: "" }));
    },
    [t],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const removeFile = () => {
    setFormData((prev) => ({ ...prev, resume: null }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // The figure with the reader's decimal mark and the unit their language
  // counts in: "1.2 MB" in English, "1,2 Mo" in French.
  const formatFileSize = (bytes: number) => {
    const oneDecimal = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    if (bytes < 1024) {
      return t("fileSizeBytes", { size: format.number(bytes) });
    }
    if (bytes < 1024 * 1024) {
      return t("fileSizeKilobytes", {
        size: format.number(bytes / 1024, oneDecimal),
      });
    }
    return t("fileSizeMegabytes", {
      size: format.number(bytes / (1024 * 1024), oneDecimal),
    });
  };

  const handleSubmit = async () => {
    if (requiredScreeningMissing) {
      showToast({
        type: "error",
        title: t("toastScreeningTitle"),
        description: t("toastScreeningBody"),
      });
      return;
    }
    // The backend requires all three; catching it here spares the user a
    // round trip that used to fail without a word.
    if (
      !formData.fullName.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim()
    ) {
      showToast({
        type: "error",
        title: t("toastContactTitle"),
        description: t("toastContactBody"),
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const apiFormData = new FormData();
      apiFormData.append("fullName", formData.fullName);
      apiFormData.append("email", formData.email);
      apiFormData.append("phone", formData.phone);
      apiFormData.append("relevantExperience", formData.relevantExperience);
      apiFormData.append(
        "selectedSkills",
        JSON.stringify(formData.selectedSkills),
      );
      apiFormData.append("earliestStartDate", formData.earliestStartDate);
      apiFormData.append("preferredSchedule", formData.preferredSchedule);
      apiFormData.append(
        "workLocationPreference",
        formData.workLocationPreference,
      );
      apiFormData.append("additionalInfo", formData.additionalInfo);
      apiFormData.append("coverLetter", formData.coverLetter);
      apiFormData.append("portfolioUrl", formData.portfolioUrl);
      apiFormData.append("personalWebsite", formData.personalWebsite);
      // Only answered questions are sent, shaped as the API expects.
      const screeningPayload = screeningQuestions
        .map((q) => ({
          question_id: q.id,
          answer: (formData.screeningAnswers[q.id] ?? []).filter((v) =>
            v.trim(),
          ),
        }))
        .filter((a) => a.answer.length);
      if (screeningPayload.length) {
        apiFormData.append(
          "screeningAnswers",
          JSON.stringify(screeningPayload),
        );
      }
      if (formData.resume) {
        apiFormData.append("resume", formData.resume);
      } else if (formData.resumeDocumentId) {
        // An id, never a URL. The server resolves it against this account's
        // own documents — see services/resumeSource.
        apiFormData.append("resumeDocumentId", formData.resumeDocumentId);
      }
      await submitJobApplication(job.id, apiFormData);
      // The draft is not removed from here. The server deletes it as part of
      // accepting the application, so a second request would only ever be
      // answered 404 "Draft not found", and it held the success screen back
      // until that answer arrived.
      setIsSubmitting(false);
      setSubmitted(true);
    } catch (err) {
      // The spinner stopping with no explanation read as "I applied" when
      // nothing was saved. The server's message names the actual problem
      // (already applied, listing no longer available, missing field).
      //
      // That message is shown as it arrived. The API answers in English in
      // both languages, by decision, and a sentence reworded here would no
      // longer be the one the server logged.
      setIsSubmitting(false);
      if (isApiStatus(err, ALREADY_APPLIED_STATUS)) setAlreadyApplied(true);
      showToast({
        type: "error",
        title: t("toastSubmitFailedTitle"),
        description:
          err instanceof Error && err.message
            ? err.message
            : t("toastSubmitFailedBody"),
      });
    }
  };

  const handleSaveDraft = async () => {
    try {
      await saveApplicationDraft(job.id, {
        jobId: job.id,
        jobTitle: job.role,
        companyName: job.company_name,
        location: job.location,
        relevantExperience: formData.relevantExperience,
        selectedSkills: formData.selectedSkills,
        earliestStartDate: formData.earliestStartDate,
        preferredSchedule: formData.preferredSchedule,
        workLocationPreference: formData.workLocationPreference,
        additionalInfo: formData.additionalInfo,
        coverLetter: formData.coverLetter,
        portfolioUrl: formData.portfolioUrl,
        personalWebsite: formData.personalWebsite,
        resumeDocumentId: formData.resumeDocumentId,
        // The answers are the part of a long application most worth saving -
        // "Draft saved" used to silently drop them.
        screeningAnswers: formData.screeningAnswers,
        savedAt: new Date().toISOString(),
      });
      showToast({
        type: "success",
        title: t("toastDraftSavedTitle"),
        description: t("toastDraftSavedBody"),
      });
    } catch (err) {
      console.error("Failed to save draft:", err);
      // A refusal that saving again cannot change is told in the server's
      // own sentence, as it arrived and in English, like a refused
      // submission above. This showed "Couldn't save draft. Please try
      // again." for every failure, which sent somebody who had already
      // applied back to a button that could only ever answer the same.
      //
      // A dropped connection or a fault on the server is different: trying
      // again is the right advice there, and that sentence is ours.
      const refusedForGood =
        err instanceof ApiError && DRAFT_REFUSED_FOR_GOOD.includes(err.status);
      if (isApiStatus(err, ALREADY_APPLIED_STATUS)) setAlreadyApplied(true);
      showToast({
        type: "error",
        title: t("toastDraftFailedTitle"),
        description: refusedForGood ? err.message : t("toastDraftFailedBody"),
      });
    }
  };

  // ── Success screen ────────────────────────────────────────

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 mobile:p-4">
        <div className="w-full max-w-lg">
          {/* Success Card */}
          <div className={`${PANEL_SURFACE} p-10 mobile:p-6 text-center mb-4`}>
            <div className="w-14 h-14 mobile:w-12 mobile:h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <HiOutlineCheckCircle className="w-8 h-8 md:w-12 md:h-12 text-emerald-500" />
            </div>
            <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-2">
              {t("successHeading")}
            </h2>
            <p className="text-sm mobile:text-xs text-gray-500 mb-1">
              {t("successFor")}
            </p>
            <p className="text-sm md:text-base mobile:text-sm font-bold text-gray-900 mb-0.5">
              {job.role}
            </p>
            <p className="text-sm mobile:text-xs text-gray-500 mb-5">
              {t("successAtCompany", { company: job.company_name })}
            </p>
            <p className="text-sm mobile:text-xs text-gray-500 leading-relaxed mb-7 max-w-sm mx-auto">
              {t("successBody")}
            </p>
            <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-4">
              <Link
                href="/dashboard/find-jobs"
                className="inline-flex items-center gap-2 px-5 py-2.5 mobile:px-4 mobile:py-2 bg-primary hover:bg-primary-hover text-white font-semibold text-sm mobile:text-xs rounded-lg transition-colors no-underline"
              >
                {t("successBrowse")}
              </Link>
              <Link
                href="/dashboard/applied-jobs"
                className="inline-flex items-center gap-2 px-5 py-2.5 mobile:px-4 mobile:py-2 bg-white border border-gray-200 text-gray-700 font-semibold text-sm mobile:text-xs rounded-lg hover:bg-gray-50 transition-colors no-underline"
              >
                <HiOutlineBriefcase className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
                {t("successApplied")}
              </Link>
            </div>
          </div>

          {/* Tip Card */}
          <div className={`${PANEL_SURFACE} px-6 py-4 mobile:px-4 mobile:py-3 text-center`}>
            <p className="text-sm mobile:text-xs text-gray-500">
              {t.rich("successTip", {
                b: (chunks) => (
                  <strong className="text-gray-700">{chunks}</strong>
                ),
              })}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      {/* Two columns from lg up. The form was max-w-2xl centred, so most of
          a wide screen was empty margin — and merely stretching the form
          would have pushed the textareas past a comfortable line length.
          The width goes to what is worth keeping in view while filling this
          in: the role itself, and how far along you are. */}
      <div className="max-w-6xl mx-auto px-6 py-8 tablet:px-4 tablet:py-6">
        {/* Page header */}
        <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-1.5">
          {t("heading")}
        </h1>
        <p className="text-sm md:text-base text-gray-500 mb-8 leading-relaxed">
          {t("intro")}
        </p>

        {/* flex with a fixed-width aside, rather than an arbitrary grid
            template. The template version did not turn up in the emitted
            stylesheet when I looked, and I could not establish why — so
            rather than ship a layout resting on a class I could not prove
            was real, this uses plain utilities whose output I did check in
            the production bundle. The precedent is `rounded-10`, which was
            not a Tailwind class at all and left every input square-cornered
            for as long as nobody looked. */}
        <div className="lg:flex lg:items-start gap-6 lg:gap-8">
          <div className="min-w-0 flex-1">


        {reviewing ? (
          <ApplicationReview groups={reviewGroups} onEdit={handleEditSection} />
        ) : (
          <>
          {/* ─── Section 1: Personal Information ─── */}
          <SectionCard
            anchorId="section-contact"
            number={section("contact").number}
            title={t("contactTitle")}
            subtitle={t("contactSubtitle")}
            complete={section("contact").complete}
          >
            <div className="space-y-5">
              {/* Paired two-up on desktop: these are short single-line fields
                  and stacking them made a form of six sections longer than it
                  needed to be. Only short fields pair — a textarea or the
                  résumé in half-width reads worse, not better. */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FormField
                  id="app-full-name"
                  label={t("fullNameLabel")}
                  required
                  help={t("fullNameHelp")}
                  preFilled={preFilled.fullName}
                  valid={formData.fullName.trim().length > 1}
                >
                  <input
                    id="app-full-name"
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    className="form-input"
                    placeholder={t("fullNamePlaceholder")}
                  />
                </FormField>

                <FormField
                  id="app-email"
                  label={t("emailLabel")}
                  required
                  help={t("emailHelp")}
                  preFilled={preFilled.email}
                  valid={/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())}
                >
                  <input
                    id="app-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    className="form-input"
                    placeholder={t("emailPlaceholder")}
                  />
                </FormField>
              </div>

              {/* PhoneField, the same component the signup and profile use.
                  This built its own label around the bare control and passed
                  `className="form-input"`, which replaced the shared box
                  styling — so the one field on the page with two inputs
                  inside one border also had different padding and a
                  different focus colour from everything around it. */}
              <PhoneField
                label={t("phoneLabel")}
                name="phone"
                value={formData.phone}
                onChange={(value) => updateField("phone", value)}
                required
                requiredLabel={t("requiredMark")}
                countryLabel={t("phoneCountryLabel")}
                helperText={t("phoneHelp")}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FormField
                  id="app-website"
                  label={t("websiteLabel")}
                  help={t("websiteHelp")}
                  valid={formData.personalWebsite.trim().length > 3}
                >
                  <input
                    id="app-website"
                    type="url"
                    inputMode="url"
                    value={formData.personalWebsite}
                    onChange={(e) => updateField("personalWebsite", e.target.value)}
                    className="form-input"
                    placeholder={t("websitePlaceholder")}
                  />
                </FormField>

                <FormField
                  id="app-portfolio"
                  label={t("portfolioLabel")}
                  help={t("portfolioHelp")}
                  valid={formData.portfolioUrl.trim().length > 3}
                >
                  <input
                    id="app-portfolio"
                    type="url"
                    inputMode="url"
                    value={formData.portfolioUrl}
                    onChange={(e) => updateField("portfolioUrl", e.target.value)}
                    className="form-input"
                    placeholder={t("portfolioPlaceholder")}
                  />
                </FormField>
              </div>
            </div>
          </SectionCard>

          {/* ─── Section 2: Work Experience & Skills ─── */}
          <SectionCard
            anchorId="section-experience"
            number={section("experience").number}
            title={t("experienceTitle")}
            subtitle={t("experienceSubtitle")}
            complete={section("experience").complete}
          >
            <div className="space-y-6">
              <div>
                <label
                  htmlFor="app-experience"
                  className={FIELD_LABEL}
                >
                  {t("experienceLabel")}
                  <RequiredMark label={t("requiredMark")} />
                </label>
                <textarea
                  id="app-experience"
                  value={formData.relevantExperience}
                  onChange={(e) =>
                    updateField("relevantExperience", e.target.value)
                  }
                  rows={5}
                  className="form-input resize-none"
                  placeholder={t("experiencePlaceholder")}
                />
                <p className="mt-1.5 text-xs text-gray-500">
                  {t("experienceHelp")}
                </p>
              </div>

              {/* The letter, under the name everyone uses for it.
                  The experience box above answers "what have you done"; this
                  answers "why this role", and people write them differently.
                  Naming it matters — applicants did not know they were writing
                  a cover letter and employers did not know they were reading
                  one. */}
              <div>
                <div className="flex items-baseline justify-between gap-3 mb-1.5 md:mb-2">
                  <label
                    htmlFor="app-cover-letter"
                    className="block text-sm font-semibold text-gray-900"
                  >
                    {t("coverLetterLabel")}
                  </label>
                  {/* A counter, because "how much should I write?" is the
                      question that stalls people at an empty box. It reports
                      length rather than enforcing it — running past the
                      suggestion is not an error. */}
                  <span
                    className={`shrink-0 text-xs tabular-nums ${
                      formData.coverLetter.length > COVER_LETTER_SUGGESTED
                        ? "text-amber-600"
                        : "text-gray-400"
                    }`}
                  >
                    {format.number(formData.coverLetter.length)}/
                    {format.number(COVER_LETTER_SUGGESTED)}
                  </span>
                </div>
                <textarea
                  id="app-cover-letter"
                  value={formData.coverLetter}
                  onChange={(e) => updateField("coverLetter", e.target.value)}
                  rows={6}
                  maxLength={COVER_LETTER_MAX}
                  className="form-input resize-none"
                  placeholder={t("coverLetterPlaceholder")}
                />
                <p className="mt-1.5 text-xs text-gray-500">
                  {t("coverLetterHelp")}
                </p>
              </div>

              <div>
                <label className={FIELD_LABEL}>
                  {t("skillsLabel")}
                </label>
                <p className="text-xs text-gray-500 mb-3">
                  {offersFallback
                    ? t("skillsHintGeneric")
                    : t("skillsHintEmployer")}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {/* The employer's list (or the fallback), plus anything the
                      applicant typed. A pool cannot know every trade — a
                      forklift ticket or thirty years on a switchboard is
                      exactly the experience this board exists to surface,
                      and it was unofferable. Their own skills come first:
                      they are the ones that were worth the typing. */}
                  {[
                    ...formData.selectedSkills.filter(
                      (skill) => !offeredSkills.includes(skill),
                    ),
                    ...offeredSkills,
                  ].map((skill) => {
                    const selected = formData.selectedSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`px-4 py-2 min-h-[44px] rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                          selected
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                        }`}
                      >
                        {selected && (
                          <span className="mr-1.5 text-red-400">✓</span>
                        )}
                        {skillName(skill)}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label htmlFor="app-add-skill" className="sr-only">
                    {t("addSkillLabel")}
                  </label>
                  <input
                    id="app-add-skill"
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        // Enter adds the skill; it must not submit the form.
                        e.preventDefault();
                        addCustomSkill();
                      }
                    }}
                    placeholder={t("addSkillPlaceholder")}
                    className="form-input flex-1 min-w-52 max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={addCustomSkill}
                    disabled={!newSkill.trim()}
                    className="min-h-[44px] px-4 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 transition-colors hover:border-primary hover:text-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-300 disabled:hover:text-gray-700"
                  >
                    {t("addSkillButton")}
                  </button>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* ─── Section 3: Availability & Preferences ─── */}
          <SectionCard
            anchorId="section-availability"
            number={section("availability").number}
            title={t("availabilityTitle")}
            subtitle={t("availabilitySubtitle")}
            complete={section("availability").complete}
          >
            <div className="space-y-5">
              <DatePickerField
                label={t("startDateLabel")}
                value={formData.earliestStartDate}
                onChange={(val) => updateField("earliestStartDate", val)}
                hint={t("startDateHint")}
                placeholder={t("startDatePlaceholder")}
              />

              <CustomDropdown
                name="preferredSchedule"
                label={t("scheduleLabel")}
                value={formData.preferredSchedule}
                onChange={(v) => updateField("preferredSchedule", v)}
                options={scheduleOptions}
                // Required by the component and never drawn here: the first
                // row, which says the same, is selected until a choice is.
                placeholder={t("noPreferenceSelected")}
                hideHeader
              />

              <CustomDropdown
                name="workLocationPreference"
                label={t("workLocationLabel")}
                value={formData.workLocationPreference}
                onChange={(v) => updateField("workLocationPreference", v)}
                options={workLocationOptions}
                placeholder={t("noPreferenceSelected")}
                hideHeader
              />
            </div>
          </SectionCard>

          {/* ─── Section 4: Upload Your Resume ─── */}
          <SectionCard
            anchorId="section-resume"
            number={section("resume").number}
            title={t("resumeTitle")}
            subtitle={t("resumeSubtitle")}
            complete={section("resume").complete}
          >
            {/* Something already on the profile, before asking for a file.
                Most applicants have uploaded a résumé once and should not have
                to find the PDF again — least of all on a phone, and least of
                all on the fourth section of a form they are most likely to
                abandon here. Uploading stays exactly where it was. */}
            {profileResumes.length > 0 && !formData.resume && (
              <fieldset className="mb-4 min-w-0">
                <legend className={FIELD_LABEL}>
                  {t("resumeFromProfile")}
                </legend>
                <div className="space-y-2">
                  {profileResumes.map((doc) => {
                    const id = String(doc._id);
                    const chosen = formData.resumeDocumentId === id;
                    // The day it was uploaded, in the reader's language. ""
                    // when the profile holds no date for it, or not a date.
                    const addedOn = localizedDay(
                      format.dateTime,
                      doc.upload_date,
                    );
                    return (
                      <label
                        key={id}
                        className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                          chosen
                            ? "border-primary bg-red-50/40"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="profile-resume"
                          value={id}
                          checked={chosen}
                          onChange={() =>
                            setFormData((prev) => ({
                              ...prev,
                              resumeDocumentId: id,
                              resume: null,
                            }))
                          }
                          className="h-4 w-4 accent-[var(--color-primary)] shrink-0"
                        />
                        <HiOutlineDocumentText className="w-5 h-5 text-gray-400 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-gray-900 truncate">
                            {doc.name}
                          </span>
                          {addedOn && (
                            <span className="block text-xs text-gray-500">
                              {t("resumeAdded", { date: addedOn })}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {formData.resumeDocumentId && (
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, resumeDocumentId: "" }))
                    }
                    className="mt-2 text-sm text-gray-600 underline underline-offset-2 hover:text-primary"
                  >
                    {t("resumeUploadInstead")}
                  </button>
                )}
              </fieldset>
            )}

            {/* Outside every branch below. It used to live inside the
                dropzone, which now unmounts once a file is attached — so
                "Choose a different file" would have had nothing to click. */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={handleFileChange}
              className="hidden"
            />

            {formData.resume ? (
              <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
                  <HiOutlineDocumentText className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm md:text-base font-medium text-gray-900 truncate">
                    {formData.resume.name}
                  </p>
                  <p className="text-xs text-gray-400">
                    {formatFileSize(formData.resume.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={removeFile}
                  className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
                  aria-label={t("resumeRemove")}
                >
                  <HiOutlineXMark className="w-5 h-5 md:w-6 md:h-6" />
                </button>
              </div>
            ) : null}

            {/* "Choose a different file" stays available with one attached.
                Swapping the dropzone out entirely meant replacing a résumé
                required finding the remove button first — two steps for what
                should be one. */}
            {formData.resume && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-gray-600 underline underline-offset-2 hover:text-primary"
              >
                <HiOutlineArrowUpTray className="w-4 h-4 shrink-0" />
                {t("resumeChooseDifferent")}
              </button>
            )}

            {!formData.resume && !formData.resumeDocumentId && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center py-10 px-6 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                  isDragging
                    ? "border-primary bg-red-50/50"
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
                  <HiOutlineArrowUpTray className="w-6 h-6 md:w-8 md:h-8 text-gray-400" />
                </div>
                {/* text-center: the column centres each line as a block, so
                    a sentence that wraps (the French one does on a phone)
                    would otherwise sit left-aligned under a centred icon. */}
                <p className="text-sm md:text-base font-medium text-gray-700 mb-1 text-center">
                  {t("resumeDropTitle")}
                </p>
                <p className="text-xs text-gray-400 mb-3 text-center">
                  {t("resumeDropBrowse")}
                </p>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs md:text-sm font-medium rounded">
                    PDF
                  </span>
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs md:text-sm font-medium rounded">
                    DOCX
                  </span>
                  <span className="text-xs md:text-sm text-gray-400">
                    {t("resumeMaxSize", { megabytes: MAX_RESUME_MEGABYTES })}
                  </span>
                </div>
              </div>
            )}
          </SectionCard>

          {/* ─── Screening questions (only when the job has them) ─── */}
          {screeningQuestions.length > 0 && (
            <SectionCard
              anchorId="section-screening"
              number={section("screening").number}
              title={t("screeningTitle")}
              subtitle={t("screeningSubtitle")}
              complete={section("screening").complete}
            >
              <div className="space-y-6">
                {screeningQuestions.map((q) => (
                  <ScreeningQuestionField
                    key={q.id}
                    question={q}
                    value={formData.screeningAnswers[q.id] ?? []}
                    onChange={(values) => setScreeningAnswer(q.id, values)}
                  />
                ))}
              </div>
            </SectionCard>
          )}

          {/* ─── Section 6: Additional Information ─── */}
          <SectionCard
            anchorId="section-extra"
            number={section("extra").number}
            title={t("extraTitle")}
            subtitle={t("extraSubtitle")}
            complete={false}
          >
            <div>
              <label className={FIELD_LABEL}>
                {t("extraLabel")}
              </label>
              <textarea
                value={formData.additionalInfo}
                onChange={(e) => updateField("additionalInfo", e.target.value)}
                rows={4}
                className="form-input resize-none"
                placeholder={t("extraPlaceholder")}
              />
              <p className="text-xs text-gray-400 flex items-start gap-2 mt-2">
                <InfoCircle className="shrink-0 mt-0.5" />
                <span>{t("extraHint")}</span>
              </p>
            </div>
          </SectionCard>
          </>
        )}

        {/* Review notice */}
        {/* Only while editing. On the review screen it would be telling
            somebody to do the thing they are already doing. */}
        {!reviewing && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-xl p-4 mb-6">
          <HiOutlineExclamationCircle className="w-5 h-5 md:w-6 md:h-6 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm md:text-base font-bold text-gray-900">
              {t("reviewNoticeTitle")}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              {t("reviewNoticeBody")}
            </p>
          </div>
        </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Review, then send. Submitting straight from the bottom of six
              sections meant the top was several screens away and checking
              was on you. */}
          {!reviewing ? (
            <button
              type="button"
              onClick={() => {
                setReviewing(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              disabled={isSubmitting || requiredScreeningMissing}
              className="flex items-center justify-center gap-2 px-8 py-3 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed tablet:w-full"
            >
              <HiOutlineCheckCircle className="w-5 h-5 md:w-6 md:h-6 shrink-0" />
              {t("reviewAndSubmit")}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || requiredScreeningMissing}
              className="flex items-center justify-center gap-2 px-8 py-3 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed tablet:w-full"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 shrink-0 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t("submitting")}
                </>
              ) : (
                <>
                  <HiOutlinePaperAirplane className="w-5 h-5 md:w-6 md:h-6 shrink-0 -rotate-45" />
                  {t("submit")}
                </>
              )}
            </button>
          )}

          {reviewing && (
            <button
              type="button"
              onClick={() => setReviewing(false)}
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-gray-200 text-gray-700 font-semibold text-sm rounded-lg hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-60 tablet:w-full"
            >
              {t("backToEditing")}
            </button>
          )}

          {/* Not once the API has said they already applied: a draft of an
              application that is already in cannot be saved. */}
          {!alreadyApplied && (
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-gray-200 text-gray-700 font-semibold text-sm rounded-lg hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-60 tablet:w-full"
            >
              <HiOutlineBookmark className="w-5 h-5 md:w-6 md:h-6 shrink-0" />
              {t("saveDraft")}
            </button>
          )}
        </div>
          </div>

          <aside className="mt-6 lg:mt-0 lg:w-80 lg:shrink-0 lg:sticky lg:top-24 space-y-6">
            {/* Job summary card */}
            <div className={`${PANEL_SURFACE} p-5 mb-6`}>
              <div className="flex items-start gap-3 md:gap-4 mb-3">
                <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
                  <HiOutlineBriefcase className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
                </div>
                <div>
                  <h3 className="text-lg md:text-2xl font-bold text-gray-900">
                    {job.role}
                  </h3>
                  <p className="text-sm md:text-base text-gray-500">
                    {job.company_name}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 md:gap-4 mt-1.5 text-xs text-gray-400">
                    {job.location && (
                      <span className="inline-flex items-center gap-2">
                        <HiOutlineMapPin className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
                        {job.location}
                      </span>
                    )}
                    {derivedJobType && (
                      <span className="inline-flex items-center gap-2">
                        <HiOutlineClock className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
                        {derivedJobType}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-xs text-emerald-600 font-medium flex items-center gap-2">
                <HiOutlineCheckCircle className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
                {t("applyingForRole")}
              </p>
            </div>

            {/* Progress bar */}
            <div className={`${PANEL_SURFACE} p-4 mb-6`}>
              {/* No gap on this row, on purpose. The English heading and
                  count fit on one line with about four pixels to spare, so
                  any gap wide enough to see pushes both onto two lines. The
                  French pair wraps whatever is done, and text-right keeps
                  the count's lines against the far edge, clear of the
                  heading. It changes nothing while the count is one line. */}
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-sm font-semibold text-gray-900">
                  {t("progressHeading")}
                </span>
                <span className="text-xs text-gray-400 text-right">
                  {t("progressCount", {
                    completed: completedCount,
                    total: countedSections.length,
                  })}
                </span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{
                    width: `${(completedCount / countedSections.length) * 100}%`,
                  }}
                />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────

function SectionCard({
  anchorId,
  number,
  title,
  subtitle,
  complete,
  children,
}: {
  anchorId?: string;
  number: number;
  title: string;
  subtitle: string;
  complete: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      id={anchorId}
      // scroll-mt so an Edit jump does not tuck the heading under the
      // sticky header it lands beneath.
      className={`${PANEL_SURFACE} p-6 mb-6 scroll-mt-24`}
    >
      <div className="flex items-start gap-3 mb-5">
        {/* A soft tinted square, matching the job card, rather than a solid
            brand-red disc. At 3xl the section heading was larger than the
            page's own h1, and a filled red circle competed with the primary
            button — two things shouting on a form whose job is to be calm. */}
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
            complete
              ? "bg-emerald-50 text-emerald-600"
              : "bg-red-50 text-primary"
          }`}
          aria-hidden="true"
        >
          {complete ? "✓" : number}
        </div>
        <div>
          <h2 className="text-lg md:text-xl font-semibold text-gray-900">
            {title}
          </h2>
          <p className="text-xs md:text-sm text-gray-400 mt-0.5">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

/**
 * A labelled field.
 *
 * `htmlFor` is the point. This rendered a `<label>` with no association that
 * did not wrap its input either, so every field on the application form was
 * an unnamed control — a screen reader announced "edit text, blank" for the
 * applicant's name, email and phone. The id is required now rather than
 * optional, so a new field cannot repeat it.
 *
 * `help` and `valid` come from the reference designs: a line of plain
 * English under each field, and a tick when it is filled in properly. We only
 * ever told people what they had got wrong. Confirmation matters more the
 * less confident the person, and that is most of this audience.
 */
function FormField({
  id,
  label,
  required,
  help,
  preFilled,
  valid,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  help?: string;
  preFilled?: boolean;
  valid?: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations("JobApplyForm");
  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-1.5 md:mb-2">
        <label
          htmlFor={id}
          className="text-sm font-semibold text-gray-900"
        >
          {label}
          {required && <RequiredMark label={t("requiredMark")} />}
        </label>
        {preFilled && (
          <span className="text-xs text-emerald-600 font-medium flex items-center gap-1.5 shrink-0">
            <HiOutlineCheckCircle className="w-4 h-4 shrink-0" />
            {t("fromProfile")}
          </span>
        )}
      </div>
      <div className="relative">
        {children}
        {valid && (
          <HiOutlineCheckCircle
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-500"
            aria-hidden="true"
          />
        )}
      </div>
      {help && <p className="mt-1.5 text-xs text-gray-500">{help}</p>}
    </div>
  );
}

function DatePickerField({
  label,
  value,
  onChange,
  hint,
  placeholder,
}: {
  label: string;
  /** The picked day as the form stores it, "2027-01-05", or "". */
  value: string;
  onChange: (val: string) => void;
  hint: string;
  /** What the button reads before a day is picked. */
  placeholder: string;
}) {
  const locale = useLocale();
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selected = value ? parse(value, "yyyy-MM-dd", new Date()) : undefined;

  return (
    <div ref={ref} className="relative">
      <label className={FIELD_LABEL}>
        {label}
      </label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="form-input w-full text-left flex items-center justify-between cursor-pointer"
      >
        <span className={value ? "text-gray-900" : "text-gray-400"}>
          {value ? localizedCalendarDay(format.dateTime, value) : placeholder}
        </span>
        <HiOutlineCalendarDays className="w-5 h-5 md:w-6 md:h-6 shrink-0 text-gray-400" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg p-3 animate-fadeIn">
          <DayPicker
            mode="single"
            locale={CALENDAR_LOCALES[locale]}
            selected={selected}
            onSelect={(day) => {
              if (day) {
                onChange(formatCalendarDate(day, "yyyy-MM-dd"));
              }
              setOpen(false);
            }}
            disabled={{ before: new Date() }}
            defaultMonth={selected || new Date()}
          />
        </div>
      )}
      <p className="text-xs text-gray-400 flex items-center gap-2 mt-2">
        {/* shrink-0: the French hint runs to two lines on a phone, and a
            flex row takes the width it is short of from the icon first. */}
        <InfoCircle className="shrink-0" />
        {hint}
      </p>
    </div>
  );
}

function InfoCircle({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`w-3.5 h-3.5 text-gray-400 ${className}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" strokeLinecap="round" />
    </svg>
  );
}
