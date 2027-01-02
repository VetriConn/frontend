/** The job builder, the postings list and drafts. Read as App.postings. */
const messages = {
  list: {
    heading: "My Postings",
    count: "You have {count, plural, one {# posting} other {# postings}}.",
    postJob: "Post a Job",
    loadErrorWhat: "your postings",
    loading: "Loading jobs...",
    columns: {
      details: "Job Details",
      status: "Status",
      applicants: "Applicants",
      datePosted: "Date Posted",
      actions: "Actions",
    },
    status: {
      draft: "Draft",
      rejected: "Rejected",
      expired: "Expired",
      onHold: "On hold",
      published: "Published",
      awaitingApproval: "Awaiting approval",
    },
    rejectionNext: "{reason} Edit the job to fix this and resubmit it for review.",
    actionsFor: "Actions for {role}",
    actions: {
      edit: "Edit posting",
      view: "View public posting",
      moveToDrafts: "Move to drafts",
      publish: "Publish posting",
      delete: "Delete posting",
    },
    page: "Showing page {page} of {total}",
    emptyTitle: "No postings yet",
    emptyBody:
      "Post your first job opening to start receiving applications from qualified candidates.",
    deleteDialog: {
      title: "Delete this posting?",
      body: "“{role}” will be removed permanently. Anyone with an open application will be told the listing is gone. This can't be undone.",
      cancel: "Cancel",
      confirm: "Delete posting",
      deleting: "Deleting…",
    },
    toasts: {
      published: "Job published",
      movedToDraft: "Job moved to draft",
      statusUpdated: "Job status updated successfully",
      updateFailed: "Update failed",
      updateFailedBody: "Couldn't update job",
      deleted: "Posting deleted",
      deletedBody: "Applicants with open applications have been notified.",
      deleteFailed: "Delete failed",
      deleteFailedBody: "Couldn't delete job",
    },
  },

  drafts: {
    heading: "Drafts",
    newDraft: "New Draft",
    loading: "Loading drafts...",
    empty: "No drafts saved yet.",
    updated: "Updated {date}",
  },

  /** The guard errors of lib/api/postings.ts, by their code. */
  errors: {
    job: "Job not returned by server",
    updatedJob: "Updated job not returned by server",
    application: "Application not returned by server",
  },

  builder: {
    postHeading: "Post a Job",
    editHeading: "Edit Your Posting",
    stepOf: "Step {step} of {total}",
    modeAriaLabel: "Posting mode",
    quickPost: "Quick post",
    fullBuilder: "Full builder",
    lockedTitle: "The full builder posts under a company profile",
    backToDashboard: "Back to Dashboard",
    checkingCompany: "Checking your company profile…",
    stepNames: {
      jobDetails: "Job Details",
      description: "Description",
      requirements: "Requirements",
      salaryLocation: "Salary & Location",
      screeningHiring: "Screening & Hiring",
      review: "Review",
      essentials: "Essentials",
      preview: "Preview",
    },
    upsell: {
      title: "Want more visibility and better matches?",
      body: "Posting as a company with the full builder captures the details that power candidate matching.",
      switch: "Switch to the full builder",
    },
    pending: {
      title: "{name} is under review.",
      body: "The full builder opens up once it's approved.",
      editing:
        "Until then you're editing the essentials, and the rest of this posting stays as it is.",
      posting:
        "In the meantime you can post this role as an individual right here. Quick post asks for the essentials and nothing more.",
      check: "Check its status",
    },
    noCompany: {
      title: "No company on your account yet.",
      body: "The full builder posts under a company profile. Screening questions, hiring stages and an FAQ all belong to a company workspace your teammates can work from.",
      unlock: "<link>Create a company</link> to unlock it.",
      editing:
        "Until then you're editing the essentials. Anything this posting already has beyond them stays exactly as it is.",
      posting:
        "For now you can still post as an individual with quick post, below.",
    },
    postAs: "Post as",
    selectCompany: "Select a company",
    individual: "{name} (individual)",
    myself: "Myself",
    companyOwned:
      "This posting and its applicants belong to the company, and your teammates can manage them.",
    personalOwned: "This posting belongs to you personally.",
    loadingDraft: "Loading draft...",
    saveDraft: "Save as Draft",
    back: "Back",
    continue: "Continue",
    publishing: "Publishing...",
    publish: "Publish Job",
    toasts: {
      checkFields: "Check the highlighted fields",
      draftUpdated: "Draft updated",
      draftUpdatedBody: "Your job draft was updated successfully",
      draftSaved: "Draft saved",
      draftSavedBody: "Your job draft was saved successfully",
      draftFailed: "Couldn't save draft",
      draftFailedBody: "Failed to save draft",
      updated: "Job updated",
      updatedBody: "Your changes are live",
      updatedOnHoldBody:
        "Your changes are saved. The listing stays off the board while your company is on hold.",
      submitted: "Job submitted for review",
      submittedBody:
        "Our team checks every listing before it goes live. We'll let you know when it's up.",
      publishFailed: "Publish failed",
      publishFailedBody: "Failed to publish",
    },
  },

  stepper: {
    ariaLabel: "Progress",
    completed: "Completed",
    inProgress: "In progress",
  },

  problems: {
    titleRequired: "Job title is required",
    titleRequiredForDraft: "Job title is required to save a draft",
    categoryRequired: "Category is required",
    cityRequired: "Location (city) is required",
    paymentTypeRequired: "Choose a payment type",
    salaryRequired:
      "Add a salary or range, or set the payment type to Volunteer / Unpaid",
    salaryOrder: "Minimum salary cannot exceed maximum",
    briefRequired: "A job brief is required",
    responsibilityRequired: "Add at least one responsibility",
  },

  options: {
    paymentType: {
      salary: "Annual Salary",
      hourly: "Hourly Rate",
      commission: "Commission-based",
      stipend: "Stipend",
      volunteer: "Volunteer / Unpaid",
    },
    currency: {
      CAD: "CAD ($)",
      USD: "USD ($)",
    },
  },

  fields: {
    jobTitle: "Job Title",
    jobTitlePlaceholder: "e.g., Customer Service Representative",
    jobTitleHelper:
      "Use clear titles so older applicants can understand the role easily.",
    category: "Category",
    jobCategory: "Job Category",
    categoryPlaceholder: "Select a category",
    jobType: "Job Type",
    jobTypePlaceholder: "Select type",
    workArrangement: "Work Arrangement",
    workArrangementPlaceholder: "Select work arrangement",
    paymentType: "Payment Type",
    paymentTypePlaceholder: "Select payment type",
    volunteerHelper:
      "This role is unpaid, so the salary boxes are switched off. The posting will read {label}.",
    currency: "Currency",
    salaryMin: "Salary (min)",
    salaryMax: "Salary (max)",
    minimum: "Minimum",
    maximum: "Maximum",
    brief: "Job Brief",
    briefPlaceholder:
      "What is this role, and what will they do day to day?",
    briefAriaLabel: "Job brief",
    responsibilities: "What You'll Do",
    responsibilitiesHelper: "List the main responsibilities - one per line.",
    responsibilitiesPlaceholder:
      "Greet and assist customers\nOperate the point-of-sale system\nKeep the work area clean and stocked",
  },

  jobDetails: {
    heading: "Job Details",
    intro: "Define the basic identity of the job you're posting.",
  },

  essentials: {
    heading: "The essentials",
    intro: "Just the basics to get your job live. You can always edit it later.",
  },

  description: {
    heading: "Job Description",
    intro:
      "Explain the role simply and honestly to help candidates understand what to expect. Use formatting to keep it scannable.",
    requirements: "What We're Looking For",
    requirementsHelper:
      "List key requirements or qualifications - one per line. Optional.",
    requirementsPlaceholder:
      "Comfortable on your feet for a full shift\nFriendly, reliable, and punctual\nRetail experience is a plus",
  },

  requirements: {
    heading: "Requirements & Experience",
    intro: "Set realistic expectations for veterans and retirees.",
    experienceLevel: "Experience Level",
    experienceLevelPlaceholder: "Select experience level",
    skills: "Required Skills",
    skillsHelper:
      "Search and pick the skills essential for this role, or type your own and press Enter.",
    physicalDemands: "Physical or Time Demands (Optional)",
    physicalDemandsPlaceholder: "Select physical or time demands",
    education: "Minimum Education",
    educationPlaceholder: "No minimum",
    clearance: "Security Clearance",
    clearancePlaceholder: "None required",
    clearanceHelper:
      "Many veterans already hold a clearance - flagging it helps matching.",
    languages: "Languages",
    languagesHelper: "Select any languages this role needs.",
    languagesAriaLabel: "Languages required",
    certifications: "Certifications or Licences (Optional)",
    certificationsPlaceholder: "e.g. First Aid, Forklift, Class 5 Licence",
    certificationsHelper: "Separate each with a comma.",
    practical: "Practical requirements",
    driversLicence: "A driver's licence is required",
    visa: "Visa sponsorship is available",
    visaDescription: "Show this if you can sponsor candidates who need it.",
    inclusion: "Inclusion & fit",
    veteranFriendly: "Veteran-friendly",
    veteranFriendlyDescription: "You welcome and value military experience.",
    returners: "Open to returners",
    returnersDescription:
      "Great for people re-entering work after a career break.",
    accommodations: "Workplace accommodations offered",
    accessible: "Physically accessible workplace",
  },

  salaryLocation: {
    heading: "Salary & Location",
    intro:
      "Be transparent about compensation and location to reduce uncertainty for applicants.",
    workSchedule: "Work Schedule",
    workSchedulePlaceholder: "Select schedule type",
    benefits: "Benefits & Perks",
    benefitsHelper: "Select everything this role offers.",
    benefitsAriaLabel: "Benefits and perks",
    openings: "Openings",
    deadline: "Application Deadline",
    startDate: "Expected Start",
    clear: "Clear",
    /** Read after "Clear", to name which date it empties. */
    clearDeadline: "application deadline",
    clearStartDate: "expected start",
  },

  review: {
    heading: "Review Your Posting",
    intro:
      "Review all the details before submitting. This is how candidates will see your posting.",
    titleFallback: "Job Title",
    preview: "Preview",
    categoryFallback: "Category",
    notSpecified: "Not specified",
    scheduleFallback: "Schedule",
    about: "About this role",
    noDescription: "No description provided.",
    requirements: "Requirements",
    experienceLevel: "Experience Level:",
    skills: "Required Skills:",
    physicalDemands: "Physical Demands:",
    summary: "Summary",
    items: {
      title: "Title",
      category: "Category",
      type: "Type",
      salary: "Salary",
      paymentType: "Payment type",
      location: "Location",
      experience: "Experience",
    },
    missing:
      "Please complete the required fields (Title, Category, Location, Salary, Job Brief and What You'll Do) before submitting.",
  },

  hiring: {
    heading: "Screening & Hiring",
    intro:
      "Optional. Ask a few screening questions to rank applicants, answer common questions up front, and show candidates what to expect. Screening never rejects anyone automatically - it only helps you sort.",
    questionsHeading: "Screening questions",
    questionsIntro:
      "Set a preferred answer and importance to rank applicants automatically.",
    addQuestion: "Add screening question",
    questionLabel: "Question {number}",
    questionPlaceholder:
      "e.g. Do you hold a valid Class 5 driver's licence?",
    moveQuestionUp: "Move question up",
    moveQuestionDown: "Move question down",
    removeQuestion: "Remove question",
    answerType: "Answer type",
    types: {
      yes_no: "Yes / No",
      single_choice: "Multiple choice (pick one)",
      multi_choice: "Multiple choice (pick many)",
      short_text: "Short answer",
    },
    importance: "Importance",
    weights: {
      "1": "1 - Nice to have",
      "2": "2 - Minor",
      "3": "3 - Important",
      "4": "4 - Major",
      "5": "5 - Critical",
    },
    options: "Options",
    optionLabel: "Option {number}",
    removeOption: "Remove option",
    addOption: "Add option",
    preferredOne: "Preferred answer",
    preferredMany: "Preferred answers",
    rankingNote: "(used for ranking - optional)",
    answers: { yes: "yes", no: "no" },
    singleChoiceNote:
      "Applicants pick one, so any answer you highlight earns full marks. Highlight several to accept a range.",
    multiChoiceNote:
      "Applicants pick as many as apply and score in proportion: two of three highlighted answers earns two thirds of this question.",
    shortTextNote: "Short answers are shown to you but aren't scored.",
    required: "Required to apply",
    knockout: "Flag prominently if not met",
    faqHeading: "Frequently asked questions",
    faqIntro: "Answer common questions so applicants don't have to ask.",
    faqQuestionPlaceholder: "Question - e.g. Is parking available?",
    faqQuestionLabel: "FAQ question {number}",
    faqAnswerPlaceholder: "Answer",
    faqAnswerLabel: "FAQ answer {number}",
    removeFaq: "Remove FAQ",
    addFaq: "Add FAQ",
    processHeading: "Hiring process",
    processIntro: "Show candidates the steps from application to offer.",
    stagePlaceholder: "Stage {number} - e.g. Phone screen",
    stageLabel: "Hiring stage {number}",
    moveUp: "Move up",
    moveDown: "Move down",
    removeStage: "Remove stage",
    addStage: "Add stage",
  },
};

export default messages;
