"use client";
import React, { useEffect, useState } from "react";
// next/link is kept for the one destination outside the locale segment, the
// company profile in the dashboard: a locale-aware link would put /fr in front
// of a URL that has no French form. Every other link and the router come from
// @/i18n/navigation, so a French reader stays on the French site.
import NextLink from "next/link";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import cloudinaryLoader from "@/lib/cloudinary-loader";
import clsx from "clsx";
import {
  HiOutlineMapPin,
  HiOutlineBriefcase,
  HiOutlineBanknotes,
  HiOutlineCalendarDays,
  HiOutlineArrowLeft,
  HiOutlineBookmark,
  HiOutlineChevronRight,
  HiOutlineBuildingOffice2,
  HiOutlineCheckCircle,
  HiOutlineHeart,
  HiOutlineShieldCheck,
  HiOutlineAcademicCap,
  HiOutlineGlobeAlt,
  HiOutlineSparkles,
  HiOutlineClock,
  HiOutlineUserGroup,
  HiOutlineIdentification,
} from "react-icons/hi2";
import { HiBookmark, HiHeart } from "react-icons/hi2";
import { Job } from "@/types/job";
import { getMyApplications } from "@/lib/api";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { getInitials } from "@/lib/initials";
import { hasApplicationDraft } from "@/lib/applicationDrafts";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useMyCompanies } from "@/hooks/useCompanies";
import { withReturnUrl } from "@/lib/auth-redirect";
import { useToaster } from "@/components/ui/Toaster";

import { localizedFieldLabel } from "@/lib/job-fields";
import { localizedJobChipLabels, localizedTagLabel } from "@/lib/job-chips";
import {
  JOB_TAG_CLASS,
  getExternalApplyUrl,
  isAggregatedJob,
  isVolunteerRole,
  localizedJobSalary,
  splitDescriptionParts,
} from "@/lib/job-display";
import { localizedDay } from "@/lib/date-utils";
import { PANEL_SURFACE } from "./panelStyles";

type JobDescriptorProps = Job;

/*
  Every word on this page that Vetriconn wrote comes from the message
  catalogues, in the reader's language: the JobDetail namespace for the page's
  own copy, JobFields for the names of the job vocabularies, and Jobs for the
  two strings the board already owns (the unpaid statement and the location
  fallback). The employer's own words, the title, the description, the
  responsibilities, the FAQ, stay exactly as written.

  The hooks need NextIntlClientProvider above them. components/layout/RootShell
  mounts it for both root layouts, and this component is rendered from one
  place, app/[locale]/jobs/[id]/JobDetailClient.tsx. A test that renders it
  has to bring the provider itself, with test-utils/renderWithIntl.
*/

/**
 * Two kinds of description reach this page. Jobs posted through the builder
 * carry a rich-text Brief as HTML. The server already stripped it down to a
 * safe formatting subset on write, so it's safe to render directly. Scraped
 * descriptions arrive as bullet fragments joined with " | ", which rendered as
 * one run-on paragraph full of pipes; those get split back into the list the
 * source meant. Anything else stays a plain paragraph.
 */
const DescriptionBody = ({ text }: { text: string }) => {
  const looksLikeHtml = /<\/?(p|ul|ol|li|br|strong|b|em|i|u|a)\b/i.test(text);
  if (looksLikeHtml) {
    return (
      <div
        className="rich-text text-sm text-gray-600 leading-relaxed"
        // Safe: sanitized server-side to a small formatting allowlist.
        dangerouslySetInnerHTML={{ __html: text }}
      />
    );
  }

  const parts = splitDescriptionParts(text);

  if (parts.length > 1) {
    return (
      <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-600 leading-relaxed">
        {parts.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }

  return (
    <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
      {text}
    </p>
  );
};

const JobDescriptor: React.FC<JobDescriptorProps> = ({
  id,
  role,
  company_name,
  company_logo,
  location,
  tags,
  compensation,
  description,
  responsibilities,
  qualifications,
  applicationLink,
  source,
  source_name,
  external_url,
  posted_as,
  company_id,
  poster_id,
  job_category,
  job_type,
  work_arrangement,
  experience_level,
  skills,
  physical_demands,
  work_schedule,
  min_qualification,
  security_clearance,
  requires_drivers_license,
  languages,
  certifications,
  benefits,
  openings,
  application_deadline,
  start_date,
  veteran_friendly,
  accommodations_offered,
  physically_accessible,
  open_to_returners,
  screening_questions,
  faqs,
  hiring_stages,
  created_at,
}) => {
  const t = useTranslations("JobDetail");
  const tJobs = useTranslations("Jobs");
  const tField = useTranslations("JobFields");
  const format = useFormatter();
  const [hasApplied, setHasApplied] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const { isSaved, isMutating, toggleSaved } = useSavedJobs();
  const { userProfile, isLoading: profileLoading } = useUserProfile();
  const router = useRouter();
  const { showToast } = useToaster();

  // Applying is where an anonymous visitor becomes a member, so every route to
  // it is gated, including the redirect out to an external board, which would
  // otherwise send the visitor away before we ever knew who they were.
  const isSignedIn = Boolean(userProfile);
  // Sign in, not sign up: most people hitting this already have an account,
  // and the sign-in page carries the return URL through to sign-up for the
  // ones who do not, so the job survives either route.
  const signInToApplyHref = withReturnUrl("/signin", `/jobs/${id}/apply`);
  const { companies } = useMyCompanies();

  // You cannot apply to a job you posted, or one posted by a company you are
  // on the hiring team of. This replaces a check that disabled Apply for the
  // whole employer role, which no longer exists, and was always the wrong
  // question: the same person applies to other people's jobs all the time.
  const isOwnListing =
    (!!poster_id && poster_id === userProfile?.id) ||
    (!!company_id && companies.some((company) => company._id === company_id));

  // Both lookups answer "has THIS account already applied / drafted?", a
  // question that has no answer without an account. They used to fire
  // unconditionally, so every anonymous view of a job page paid two
  // guaranteed-401 requests (and logged a console error for the draft one).
  // Now they wait for the profile to resolve and only run signed in.
  useEffect(() => {
    let isMounted = true;

    if (profileLoading) return;
    if (!isSignedIn) {
      setHasApplied(false);
      return;
    }

    const loadApplications = async () => {
      try {
        const applications = await getMyApplications();
        if (!isMounted) return;

        const alreadyApplied = applications.some((application) => {
          const jobRef = application.job_id;
          if (typeof jobRef === "string") {
            return jobRef === id;
          }
          return jobRef.id === id || jobRef._id === id;
        });

        setHasApplied(alreadyApplied);
      } catch {
        // ignore - a failed lookup only hides the "already applied" hint
      }
    };

    loadApplications();

    return () => {
      isMounted = false;
    };
  }, [id, isSignedIn, profileLoading]);

  useEffect(() => {
    let cancelled = false;

    if (profileLoading) return;
    if (!isSignedIn) {
      setHasDraft(false);
      return;
    }

    async function checkDraft() {
      try {
        const result = await hasApplicationDraft(id);
        if (!cancelled) {
          setHasDraft(result);
        }
      } catch (err) {
        console.error("Error checking draft:", err);
      }
    }
    checkDraft();
    return () => {
      cancelled = true;
    };
  }, [id, isSignedIn, profileLoading]);

  const handleToggleSave = async () => {
    if (isMutating(id)) return;

    // Saving is for your own account, so it needs one.
    if (!isSignedIn) {
      router.push(withReturnUrl("/signin", `/jobs/${id}`));
      return;
    }

    try {
      await toggleSaved(id);
    } catch (err) {
      // This used to swallow every failure, so a save that did not work looked
      // exactly like one that did, which is how a real bug went unnoticed:
      // the button did nothing and said nothing.
      //
      // A message thrown by the API is the backend's own wording and is
      // English only. It is shown rather than swallowed, as on the sign-in
      // page; the title and our own fallback are translated.
      showToast({
        type: "error",
        title: t("saveFailedTitle"),
        description: err instanceof Error ? err.message : t("saveFailedBody"),
      });
    }
  };

  const externalApplyUrl = getExternalApplyUrl({
    source,
    source_name,
    external_url,
    applicationLink,
  });
  const isAggregated = isAggregatedJob({ source });
  // Attribution for an aggregated listing. The board's name is a proper noun
  // and is printed as it arrived; a listing that names no board gets a
  // sentence of its own, because "an external job board" cannot be dropped
  // into a French sentence the way a name can.
  const sourceName = source_name?.trim();
  const sourceLine = sourceName
    ? t("listedVia", { source: sourceName })
    : t("listedViaExternal");

  // Straight column reads. This used to scan tags against a hardcoded list
  // and default to "Full-Time", inventing a fact for any listing that
  // didn't state one. Absent renders as nothing.
  const jobTypeLabel = localizedFieldLabel(tField, "jobType", job_type);
  // The breadcrumb's middle step: the industry, else the first tag, else a
  // general heading. `||` and not `??`, so a tag that is blank falls through
  // to the fallback instead of leaving an empty step between two chevrons.
  const category =
    localizedFieldLabel(tField, "industry", job_category) ||
    (tags.length > 0 ? localizedTagLabel(tField, tags[0].name) : "") ||
    t("categoryFallback");
  const locationLabel = location || tJobs("locationFallback");

  // What the role pays, where the pay goes. Three answers: unpaid, a figure,
  // or nothing stated. An unpaid role says so in words, in the header and in
  // the summary, because a reader who arrives from a shared link has no board
  // badge to tell them, and "no pay row" reads as "pay not stated". A figure
  // is written out in the reader's language by localizedJobSalary, which
  // returns null for a volunteer role; a source's own wording is printed as
  // it arrived.
  const isVolunteer = isVolunteerRole({ compensation });
  const payDisplay = isVolunteer
    ? tJobs("volunteerBadge")
    : localizedJobSalary(tJobs, format.number, { compensation });
  const companyInitials = getInitials(company_name, "CO");

  // A deadline, a start date or the day the listing went up, in the reader's
  // language. Formatted through next-intl so the server and the browser use
  // the one time zone the provider carries, and agree on the day. The rule is
  // localizedDay's, which the application form prints its dates with too.
  const formatDay = (value: string | undefined): string =>
    localizedDay(format.dateTime, value);

  // Skills arrive as one free-text field; each entry gets its own line.
  const skillItems = (skills ?? "")
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  const experienceLevelLabel = localizedFieldLabel(
    tField,
    "experienceLevel",
    experience_level,
  );
  const experienceRequirement = experienceLevelLabel
    ? t("experienceRequirement", { level: experienceLevelLabel })
    : null;

  // Structured multi-value fields from the job builder. A code the
  // vocabulary does not know is de-slugged by localizedFieldLabel rather
  // than dropped, and the Set keeps one name from rendering twice.
  const isLabel = (label: string | null): label is string => Boolean(label);
  const languageLabels = [
    ...new Set(
      (languages ?? [])
        .map((code) => localizedFieldLabel(tField, "language", code))
        .filter(isLabel),
    ),
  ];
  const benefitLabels = [
    ...new Set(
      (benefits ?? [])
        .map((code) => localizedFieldLabel(tField, "benefit", code))
        .filter(isLabel),
    ),
  ];
  const certificationItems = (certifications ?? []).filter(Boolean);

  // Phase-2 public content.
  const hiringStages = (hiring_stages ?? []).filter(Boolean);
  const faqItems = (faqs ?? []).filter((f) => f.question && f.answer);
  const screeningCount = (screening_questions ?? []).length;

  // The "Is this job right for you?" cards. Each maps to a real attribute the
  // employer set, so the heart only lights up when the job genuinely meets that
  // criterion, with no invented promises.
  const fitCards = [
    {
      title: t("fitVeteranTitle"),
      description: t("fitVeteranBody"),
      lit: Boolean(veteran_friendly),
    },
    {
      title: t("fitReturnersTitle"),
      description: t("fitReturnersBody"),
      lit: Boolean(open_to_returners),
    },
    {
      title: t("fitAccessibleTitle"),
      description: t("fitAccessibleBody"),
      lit: Boolean(accommodations_offered) || Boolean(physically_accessible),
    },
    {
      title: t("fitBenefitsTitle"),
      description: t("fitBenefitsBody"),
      lit: (benefits?.length ?? 0) > 0,
    },
  ];

  // See Job.created_at for what this date marks on each kind of listing.
  const listedDay = formatDay(created_at);
  const metaItems = [
    { icon: HiOutlineMapPin, label: locationLabel },
    ...(jobTypeLabel ? [{ icon: HiOutlineBriefcase, label: jobTypeLabel }] : []),
    ...(payDisplay ? [{ icon: HiOutlineBanknotes, label: payDisplay }] : []),
    // The listing's own date, or no chip at all. This was the constant
    // "Posted recently" on every listing, a year-old one included. Absolute,
    // not "3 days ago": the page is cached, so a relative age goes stale
    // and can differ between the server's render and the browser's.
    ...(listedDay
      ? [
          {
            icon: HiOutlineCalendarDays,
            label: t(isAggregated ? "listedOn" : "postedOn", {
              date: listedDay,
            }),
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-6 md:px-6 md:py-8">
        {/* Breadcrumb. Sticks to the top so it stays while the details scroll.
            Its background matches the page, so content slides seamlessly under. */}
        <nav
          aria-label={t("breadcrumbLabel")}
          className="sticky top-0 z-20 flex items-center gap-1.5 text-sm text-gray-500 bg-gray-50 py-3 -mx-4 px-4 md:-mx-6 md:px-6 mb-4"
        >
          <Link
            href="/jobs"
            className="hover:text-gray-700 transition-colors no-underline text-gray-500"
          >
            {t("breadcrumbJobs")}
          </Link>
          <HiOutlineChevronRight className="w-3 h-3 md:w-4 md:h-4 shrink-0 text-gray-400" />
          <span className="text-gray-400">{category}</span>
          <HiOutlineChevronRight className="w-3 h-3 md:w-4 md:h-4 shrink-0 text-gray-400" />
          <span className="text-gray-700 font-medium truncate max-w-50">
            {role}
          </span>
        </nav>

        {/* Two-column layout. No items-start: the columns stretch to equal
            height so the sidebar's sticky card has room to hold as you scroll,
            and only the details column actually moves.

            Every responsive class in this file is md:, and that is deliberate.
            md: is min-width 48rem and the tablet: variant is max-width 48em,
            so at exactly 768px, an iPad in portrait, both match. This row
            used to switch on md: while the sidebar went full width on
            tablet:, and at that one width the row was horizontal with a
            full-width sidebar that could not shrink: the details column
            measured 0px and the summary card sat on top of the title. Keep
            the row and the sidebar on one family, so no width gets both. */}
        <div className="flex flex-col md:flex-row gap-4 md:gap-8">
          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Tags */}
            <div className="flex flex-wrap gap-2 mb-5">
              {localizedJobChipLabels(tField, {
                tags,
                job_category,
                job_type,
                work_arrangement,
              }).map((chip) => (
                <span key={chip} className={JOB_TAG_CLASS}>
                  {chip}
                </span>
              ))}
            </div>

            {/* Title */}
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3 leading-tight">
              {role}
            </h1>

            {/* Company info */}
            <div className="flex items-center gap-3 mb-6">
              {company_logo ? (
                <Image
                  loader={cloudinaryLoader}
                  src={company_logo}
                  alt={company_name}
                  width={40}
                  height={40}
                  className="w-10 h-10 rounded-lg object-contain border border-gray-200"
                  sizes="40px"
                  loading="lazy"
                  style={{ aspectRatio: '1' }}
                />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <span className="text-xs font-semibold text-primary">
                    {companyInitials || "CO"}
                  </span>
                </div>
              )}
              <div>
                {/* Only postings made under a vetted Company Page have a
                    profile to link to. Individual postings render as plain
                    text, as before.

                    The profile lives in the dashboard and there is no public
                    copy. A signed-out reader following this from a job
                    listing hits AuthGuard and is sent to /signin carrying a
                    redirect back here, so they land on the profile once they
                    are in rather than on a dead end. */}
                {posted_as === "company" && company_id ? (
                  <NextLink
                    href={`/dashboard/companies/${company_id}/profile`}
                    className="text-base font-semibold text-gray-900 hover:text-primary no-underline"
                  >
                    {company_name}
                  </NextLink>
                ) : (
                  <p className="text-base font-semibold text-gray-900">
                    {company_name}
                  </p>
                )}
                {/* Only for listings posted here. An aggregated listing has
                    no vetted employer behind it - badging it "trusted" would
                    vouch for a company we've never dealt with. External ones
                    get their source attributed instead. */}
                {isAggregated ? (
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <HiOutlineGlobeAlt className="w-4 h-4 md:w-5 md:h-5 text-gray-400 shrink-0" />
                    {sourceLine}
                  </p>
                ) : (
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <HiOutlineShieldCheck className="w-4 h-4 md:w-5 md:h-5 text-emerald-500 shrink-0" />
                    {t("trustedEmployer")}
                  </p>
                )}
              </div>
            </div>

            {/* Metadata row

                shrink-0 on the icon, here and on every icon below that sits
                beside a label: the label can run to two lines (a French
                benefit, "Se connecter pour postuler" at the largest text
                size), and a flex row takes the width it is short of from
                whatever is allowed to give, the icon included. */}
            <div className="flex flex-wrap gap-3 mb-8 pb-8 border-b border-gray-200">
              {metaItems.map((item, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3.5 py-2"
                >
                  <item.icon className="w-4 h-4 md:w-5 md:h-5 text-gray-400 shrink-0" />
                  <span className="text-sm text-gray-700">{item.label}</span>
                </div>
              ))}
            </div>

            {/* About This Role */}
            {description && (
              <section className="mb-8">
                <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-3">
                  {t("aboutHeading")}
                </h2>
                <DescriptionBody text={description} />
              </section>
            )}

            {/* What You'll Do */}
            {responsibilities.length > 0 && (
              <section className="mb-8">
                <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-4">
                  {t("responsibilitiesHeading")}
                </h2>
                <ul className="space-y-3">
                  {responsibilities.map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="mt-1.5 w-2 h-2 rounded-full bg-red-500 shrink-0" />
                      <span className="text-sm text-gray-600 leading-relaxed">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* What We're Looking For: the structured requirements, plus
                any free-form qualification bullets. Experience and skills
                used to be smuggled into qualifications[] as raw slugs, so
                this section opened with a bullet reading "mid". */}
            {(qualifications.length > 0 ||
              experience_level ||
              skillItems.length > 0 ||
              certificationItems.length > 0) && (
              <section className="mb-8">
                <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-4">
                  {t("requirementsHeading")}
                </h2>
                <ul className="space-y-3">
                  {experienceRequirement && (
                    <li className="flex items-start gap-3">
                      <HiOutlineCheckCircle className="w-5 h-5 md:w-6 md:h-6 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-600 leading-relaxed">
                        {experienceRequirement}
                      </span>
                    </li>
                  )}
                  {[...skillItems, ...qualifications, ...certificationItems].map(
                    (item, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <HiOutlineCheckCircle className="w-5 h-5 md:w-6 md:h-6 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="text-sm text-gray-600 leading-relaxed">
                          {item}
                        </span>
                      </li>
                    ),
                  )}
                </ul>
              </section>
            )}

            {/* Benefits & Perks */}
            {benefitLabels.length > 0 && (
              <section className="mb-8">
                <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-4">
                  {t("benefitsHeading")}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {benefitLabels.map((label) => (
                    <span
                      key={label}
                      className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-primary/20 px-3 py-1.5 text-sm font-medium text-primary"
                    >
                      <HiOutlineSparkles className="w-4 h-4 shrink-0" />
                      {label}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Hiring Process */}
            {hiringStages.length > 0 && (
              <section className="mb-8">
                <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-4">
                  {t("hiringProcessHeading")}
                </h2>
                <ol className="space-y-3">
                  {hiringStages.map((stage, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                        {i + 1}
                      </span>
                      <span className="text-sm text-gray-700">{stage}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Screening note. The questions themselves are answered at apply
                time, so here we just set the expectation. One plural message
                per language, because French agrees the adjective and the
                relative pronoun with the number as well as the noun. */}
            {screeningCount > 0 && (
              <div className={`${PANEL_SURFACE} mb-8 flex items-start gap-2.5 p-4`}>
                <HiOutlineCheckCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <p className="text-sm text-gray-600 leading-relaxed">
                  {t("screeningNote", { count: screeningCount })}
                </p>
              </div>
            )}

            {/* FAQs */}
            {faqItems.length > 0 && (
              <section className="mb-8">
                <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-4">
                  {t("faqHeading")}
                </h2>
                <div className="space-y-3">
                  {faqItems.map((faq, i) => (
                    <details key={i} className={`${PANEL_SURFACE} group p-4`}>
                      <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium text-gray-900 list-none">
                        {faq.question}
                        <HiOutlineChevronRight className="w-4 h-4 shrink-0 text-gray-400 transition-transform group-open:rotate-90" />
                      </summary>
                      <p className="mt-2 text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                        {faq.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {/* Is This Job Right for You? */}
            <section className="mb-8">
              <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-4">
                {t("fitHeading")}
              </h2>
              {/* Two columns from lg:, not md:. Between md: and lg: the
                  details column is 368px to 623px wide, because the sidebar
                  takes 320px of the row. Two cards across it were 172px
                  each at a 768px viewport, and "Accommodating" at the 24px
                  card title does not fit in 172px: it ran 65px out of its
                  card and over the one beside it, and still 32px at 834px.
                  A smaller title does not rescue it, the word is still 16px
                  too wide at 18px. One column does, with nothing resized. */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                {fitCards.map((card, i) => (
                  <div
                    key={i}
                    className={`rounded-xl border p-5 transition-colors ${
                      card.lit
                        ? "bg-white border-primary/30"
                        : "bg-gray-50/60 border-gray-200"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${
                        card.lit ? "bg-red-50" : "bg-gray-100"
                      }`}
                    >
                      {/* The filled heart used to carry this as an aria-label,
                          which no screen reader ever read: the icon set
                          renders every icon with aria-hidden="true", and a
                          hidden element has no name to announce. The icon
                          stays decorative and the words sit beside it.

                          An unlit card gets its own words. A sighted reader
                          sees it greyed out; without them a screen reader
                          read its title and its promise exactly as it read a
                          lit one, so "Veteran-Friendly: this employer
                          welcomes military experience" was announced for a
                          job whose employer never said so. */}
                      {card.lit ? (
                        <>
                          <HiHeart className="w-5 h-5 md:w-6 md:h-6 text-primary" />
                          <span className="sr-only">{t("fitMet")}</span>
                        </>
                      ) : (
                        <>
                          <HiOutlineHeart className="w-5 h-5 md:w-6 md:h-6 text-gray-300" />
                          <span className="sr-only">{t("fitNotStated")}</span>
                        </>
                      )}
                    </div>
                    <h3
                      className={`text-lg md:text-2xl font-bold mb-1 ${
                        card.lit ? "text-gray-900" : "text-gray-400"
                      }`}
                    >
                      {card.title}
                    </h3>
                    <p
                      className={`text-xs leading-relaxed ${
                        card.lit ? "text-gray-500" : "text-gray-400"
                      }`}
                    >
                      {card.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar. Sticky just below the sticky breadcrumb, so the Job
              Summary stays in view while only the details column scrolls. */}
          <div className="w-full md:w-80 shrink-0">
            <div className="sticky top-16">
              <div className={`${PANEL_SURFACE} p-6`}>
                <h3 className="text-lg md:text-2xl font-bold text-gray-900 mb-5">
                  {t("summaryHeading")}
                </h3>

                <div className="space-y-4 mb-6">
                  <div className="flex items-start gap-3">
                    <HiOutlineBriefcase className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400 mb-0.5">
                        {t("summaryTitle")}
                      </p>
                      <p className="text-sm font-medium text-gray-900">
                        {role}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <HiOutlineBuildingOffice2 className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400 mb-0.5">
                        {t("summaryCompany")}
                      </p>
                      <p className="text-sm font-medium text-gray-900">
                        {company_name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <HiOutlineMapPin className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400 mb-0.5">
                        {t("summaryLocation")}
                      </p>
                      <p className="text-sm font-medium text-gray-900">
                        {locationLabel}
                      </p>
                    </div>
                  </div>

                  {jobTypeLabel && (
                    <div className="flex items-start gap-3">
                      <HiOutlineCalendarDays className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-gray-400 mb-0.5">
                          {t("summaryJobType")}
                        </p>
                        <p className="text-sm font-medium text-gray-900">
                          {jobTypeLabel}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* The structured conditions the form collects, the
                      details this audience actually filters a job on. The
                      French labels for physical demands and security
                      clearance are feminine nouns on purpose: the values in
                      JobFields agree with them ("Légères", "Non requise"). */}
                  {(
                    [
                      {
                        icon: HiOutlineBriefcase,
                        label: t("summaryWorkArrangement"),
                        value: localizedFieldLabel(
                          tField,
                          "workArrangement",
                          work_arrangement,
                        ),
                      },
                      {
                        icon: HiOutlineCalendarDays,
                        label: t("summaryWorkSchedule"),
                        value: localizedFieldLabel(
                          tField,
                          "workSchedule",
                          work_schedule,
                        ),
                      },
                      {
                        icon: HiOutlineBriefcase,
                        label: t("summaryPhysicalDemands"),
                        value: localizedFieldLabel(
                          tField,
                          "physicalDemands",
                          physical_demands,
                        ),
                      },
                      {
                        icon: HiOutlineAcademicCap,
                        label: t("summaryMinEducation"),
                        value: localizedFieldLabel(
                          tField,
                          "minQualification",
                          min_qualification,
                        ),
                      },
                      {
                        icon: HiOutlineShieldCheck,
                        label: t("summarySecurityClearance"),
                        value: localizedFieldLabel(
                          tField,
                          "securityClearance",
                          security_clearance,
                        ),
                      },
                      {
                        icon: HiOutlineGlobeAlt,
                        label: t("summaryLanguages"),
                        value: languageLabels.join(", "),
                      },
                      {
                        icon: HiOutlineIdentification,
                        label: t("summaryDriversLicence"),
                        value: requires_drivers_license
                          ? t("driversLicenceRequired")
                          : "",
                      },
                      {
                        icon: HiOutlineUserGroup,
                        label: t("summaryOpenings"),
                        value: openings ? format.number(openings) : "",
                      },
                      {
                        icon: HiOutlineClock,
                        label: t("summaryDeadline"),
                        value: formatDay(application_deadline),
                      },
                      {
                        icon: HiOutlineCalendarDays,
                        label: t("summaryStartDate"),
                        value: formatDay(start_date),
                      },
                    ] satisfies {
                      icon: React.ComponentType<{ className?: string }>;
                      label: string;
                      value: string | null;
                    }[]
                  )
                    .filter((row) => Boolean(row.value))
                    .map((row) => (
                      <div key={row.label} className="flex items-start gap-3">
                        <row.icon className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-gray-400 mb-0.5">
                            {row.label}
                          </p>
                          <p className="text-sm font-medium text-gray-900">
                            {row.value}
                          </p>
                        </div>
                      </div>
                    ))}

                  {/* The pay row. An unpaid role keeps the row and says so:
                      it is labelled "Pay" there, since "Pay Range" over
                      "Volunteer, unpaid" promises a range that is not one. */}
                  {payDisplay && (
                    <div className="flex items-start gap-3">
                      <HiOutlineBanknotes className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-gray-400 mb-0.5">
                          {isVolunteer ? t("summaryPay") : t("summaryPayRange")}
                        </p>
                        <p className="text-sm font-medium text-gray-900">
                          {payDisplay}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* The application finishes on another site, so set that
                    expectation before the click - but neutrally, without
                    naming where the listing came from. */}
                {externalApplyUrl && (
                  <p className="text-xs text-gray-500 mb-2.5">
                    {t("externalApplyNote")}
                  </p>
                )}

                {/* Apply Button */}
                {profileLoading ? (
                  // Held rather than guessed: rendering the signed-out label
                  // first and swapping it a moment later reads as a glitch.
                  <div
                    className="w-full h-11 rounded-lg bg-gray-100 animate-pulse mb-3"
                    aria-hidden="true"
                  />
                ) : !isSignedIn ? (
                  <Link
                    href={signInToApplyHref}
                    className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary-hover text-white font-semibold text-sm py-3 px-4 rounded-lg transition-colors no-underline mb-3"
                  >
                    {t("signInToApply")}
                    <HiOutlineArrowLeft className="w-5 h-5 md:w-6 md:h-6 shrink-0 rotate-180" />
                  </Link>
                ) : isOwnListing ? (
                  <button
                    type="button"
                    disabled
                    className="flex items-center justify-center gap-2 w-full bg-gray-200 text-gray-600 font-semibold text-sm py-3 px-4 rounded-lg cursor-not-allowed mb-3"
                  >
                    {t("ownListing")}
                  </button>
                ) : externalApplyUrl ? (
                  <a
                    href={externalApplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary-hover text-white font-semibold text-sm py-3 px-4 rounded-lg transition-colors no-underline mb-3"
                  >
                    {t("applyNow")}
                    <HiOutlineArrowLeft className="w-5 h-5 md:w-6 md:h-6 shrink-0 rotate-180" />
                  </a>
                ) : hasApplied ? (
                  <button
                    disabled
                    className="flex items-center justify-center gap-2 w-full bg-gray-200 text-gray-600 font-semibold text-sm py-3 px-4 rounded-lg cursor-not-allowed mb-3"
                  >
                    {t("alreadyApplied")}
                  </button>
                ) : (
                  <Link
                    href={`/jobs/${id}/apply`}
                    className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary-hover text-white font-semibold text-sm py-3 px-4 rounded-lg transition-colors no-underline mb-3"
                  >
                    {hasDraft ? t("continueDraft") : t("applyForJob")}
                    <HiOutlineArrowLeft className="w-5 h-5 md:w-6 md:h-6 shrink-0 rotate-180" />
                  </Link>
                )}

                {/* Save Button. Hidden on your own listing (you can't save
                    your own job). */}
                {!isOwnListing && (
                <button
                  onClick={handleToggleSave}
                  disabled={isMutating(id)}
                  className={clsx(
                    "flex items-center justify-center gap-2 w-full font-semibold text-sm py-3 px-4 rounded-lg transition-colors cursor-pointer mb-6",
                    isSaved(id)
                      ? "bg-primary/10 border border-primary text-primary hover:bg-primary/20"
                      : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50",
                    isMutating(id) && "opacity-60 cursor-not-allowed",
                  )}
                >
                  {isSaved(id) ? (
                    <HiBookmark className="w-5 h-5 md:w-6 md:h-6 shrink-0" />
                  ) : (
                    <HiOutlineBookmark className="w-5 h-5 md:w-6 md:h-6 shrink-0" />
                  )}
                  {isMutating(id)
                    ? t("saving")
                    : isSaved(id)
                      ? t("jobSaved")
                      : t("saveJob")}
                </button>
                )}

                {/* Info notices. No `space-y-3`: it only puts margin between
                    siblings and there is one notice here, so it emitted
                    nothing. The rule below is real. */}
                <div className="pt-5 border-t border-gray-100">
                  <div className="flex items-start gap-2.5">
                    <HiOutlineCheckCircle className="w-4 h-4 md:w-5 md:h-5 text-emerald-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-gray-500 leading-relaxed">
                      {t("profileTip")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobDescriptor;
