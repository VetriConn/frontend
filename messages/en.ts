/**
 * English message catalogue. The source of truth for both the copy and the
 * shape of the catalogue.
 *
 * Why a TypeScript module and not the messages/en.json that next-intl's docs
 * show. Two reasons, both about catching mistakes at build time:
 *
 *  1. messages/fr.ts declares itself as `Messages`, the type derived from
 *     this file. A key added here and forgotten in French fails
 *     `tsc --noEmit` instead of silently falling back to English at runtime,
 *     which is exactly the failure that leaves half-translated pages in
 *     production.
 *  2. __tests__/copy/noDashes.test.ts walks .ts and .tsx files. Copy in JSON
 *     would have slipped out from under the project's no-dash rule; here it
 *     stays covered by the test that already exists.
 *
 * Writing rules for anything added below. No em or en dashes, in either
 * language (use a comma or a full stop; the test enforces it). Keep one
 * namespace per surface. Values may use ICU placeholders ({count}) and
 * tag markup for t.rich() (<link>...</link>); both must survive translation.
 */

const en = {
  /** Copy that genuinely recurs across surfaces. Not a dumping ground. */
  Common: {
    skipToContent: "Skip to main content",
    getStarted: "Get started",
    browseJobs: "Browse jobs",
    createAccount: "Create account",
    signIn: "Sign in",
    contactUs: "Contact us",
    learnMore: "Learn more",
    loading: "Loading...",
    partTime: "Part-time",
    fullTime: "Full-time",
    volunteer: "Volunteer",
    remoteAndOnSite: "Remote and on-site",
  },

  /**
   * Canadian provinces and territories, by the code the API stores.
   *
   * A vocabulary rather than a surface, which is the one exception to the
   * one-namespace-per-surface rule above: the same thirteen names are read by
   * the events list, the events filter and the sign-up wizard, and a name that
   * differed between them would be the same bug three times.
   *
   * The keys ARE the codes from lib/job-fields.ts, not descriptive names, so
   * there is no table mapping one to the other and nothing to keep in step.
   * lib/regions.ts calls t(code) straight through; a code with no entry here
   * is a type error there rather than a MISSING_MESSAGE on the page.
   *
   * The codes themselves never move: they are the wire contract the API
   * validates state_province against, and the backend holds the same list in
   * src/constants/jobFields.ts. Only the words below are copy.
   *
   * Six of the thirteen are spelled the same in both languages, which is why
   * __tests__/copy/messageCatalogues.test.ts lists them as shared by design.
   */
  Provinces: {
    AB: "Alberta",
    BC: "British Columbia",
    MB: "Manitoba",
    NB: "New Brunswick",
    NL: "Newfoundland and Labrador",
    NS: "Nova Scotia",
    NT: "Northwest Territories",
    NU: "Nunavut",
    ON: "Ontario",
    PE: "Prince Edward Island",
    QC: "Quebec",
    SK: "Saskatchewan",
    YT: "Yukon",
  },

  /** The public header and footer. */
  Nav: {
    homeAriaLabel: "Vetriconn home",
    toggleMenu: "Toggle menu",
    home: "Home",
    jobs: "Jobs",
    community: "Community",
    about: "About",
    faq: "FAQ",
    contact: "Contact us",
    dashboard: "Dashboard",
    footerPoliciesHeading: "Privacy and policies",
    footerCompanyHeading: "Company",
    terms: "Terms and conditions",
    privacy: "Privacy policy",
    cookies: "Cookie policy",
    copyright: "Vetriconn {year}. All rights reserved.",
    badgeAlt: "Committed to PIPEDA-compliant privacy practices",
    facebook: "Vetriconn on Facebook",
    linkedin: "Vetriconn on LinkedIn",
    needHelp: "Need help?",
    contactSupport: "Contact support",
    termsOfService: "Terms of service",
    goToHomepage: "Go to homepage",
  },

  /** The language switcher in the header and footer. */
  LanguageSwitcher: {
    label: "Language",
    /** Announced when the choice changes, for screen reader users. */
    switchTo: "View this page in {language}",
  },

  /**
   * Page titles and descriptions. These are copy a reader sees in a search
   * result, so they are translated like anything else rather than living in
   * lib/seo.ts as configuration.
   */
  Metadata: {
    homeTitle: "Jobs for retirees and veterans in Canada",
    homeDescription:
      "Find meaningful jobs for retirees and veterans in Canada. Part-time, full-time, and volunteer opportunities for seniors.",
    jobsTitle: "Browse jobs for retirees and veterans",
    jobsDescription:
      "Search flexible job opportunities for retirees, veterans, and seniors across Canada. Part-time roles and remote work available.",
    aboutTitle: "About us, reconnecting experience with opportunity",
    aboutDescription:
      "Learn about Vetriconn's mission to strengthen the Canadian workforce by reconnecting retirees and veterans with meaningful employment and volunteer opportunities.",
    faqTitle: "Frequently asked questions",
    faqDescription:
      "Find answers to common questions about Vetriconn, our platform for connecting Canadian retirees and veterans with jobs, volunteer roles, and community opportunities.",
    signinTitle: "Sign in",
    signinDescription:
      "Sign in to your Vetriconn account to browse and apply for jobs designed for retirees and veterans in Canada.",
    signupTitle: "Join Vetriconn",
    signupDescription:
      "Create your free account to access jobs for retirees and veterans in Canada. Connect with employers seeking experienced professionals.",
    forgotPasswordTitle: "Reset your password",
    forgotPasswordDescription:
      "Ask for a link to reset the password on your Vetriconn account.",
    resetPasswordTitle: "Choose a new password",
    resetPasswordDescription: "Set a new password for your Vetriconn account.",
    privacyTitle: "Privacy policy",
    privacyDescription:
      "What Vetriconn collects, why, who sees it, how long it is kept, and the rights you have over it under Canadian privacy law.",
    termsTitle: "Terms and conditions",
    termsDescription:
      "The terms you agree to when you use Vetriconn, covering job seekers, employers, publishers, all users, and the refund policy.",
    cookiesTitle: "Cookie policy",
    cookiesDescription:
      "How Vetriconn uses cookies, why, how long they last, and how to turn them off.",
    jobFallbackDescription:
      "Apply for {role} at {company}. Find jobs for retirees and veterans in Canada on Vetriconn.",
    eventsTitle: "Events for retirees and veterans in Canada",
    eventsDescription:
      "Career fairs, workshops, commemorations and volunteering days for Canadian retirees and veterans. Find what is on near you, in person or online.",
    newsTitle: "News for retirees and veterans in Canada",
    newsDescription:
      "Headlines from Veterans Affairs Canada, National Defence and the Government of Canada, each one linking to the department's own release.",
    communityTitle: "Community for retirees and veterans in Canada",
    communityDescription:
      "Events, news and a place to connect for Canadian retirees and veterans. The parts of Vetriconn that are not about applying for a job.",
  },

  /** The home page, section by section. */
  Home: {
    heroHeadline: {
      /**
       * Split because two of the words carry a brush underline and one is
       * coloured. Kept as separate keys rather than tag markup so a
       * translator can reorder the sentence freely: French puts the verb
       * and the objects in a different order and a single string with
       * inline tags would force the English word order.
       */
      lead: "Reconnecting",
      retirees: "retirees",
      and: "and",
      veterans: "veterans",
      through: "through",
      purposefulWork: "purposeful work",
    },
    heroBody:
      "From careers to causes, we connect you to purposeful opportunities quickly, easily, and on your terms.",
    heroEmployerCta: "Hiring? Post a job",
    carouselLabel: "Photos of people at work",
    carouselPause: "Pause image rotation",
    carouselResume: "Resume image rotation",
    carouselAlt1: "Veteran finding new career",
    carouselAlt2: "Retiree at work",
    carouselAlt3: "Professional collaboration",

    aboutEyebrow: "Who it's for",
    aboutHeadlinePrefix: "Decades of experience",
    aboutHeadlineHighlight: "don't expire",
    aboutBody:
      "Retiring, already retired, or leaving the forces - what you learned still works. Find Canadian employers who want it, on the hours you choose.",
    aboutImageAlt:
      "An experienced worker back at the bench, doing skilled work",

    benefitsEyebrow: "Why Vetriconn",
    benefitsHeadlinePrefix: "Work that fits",
    benefitsHeadlineHighlight: "your life",
    benefitsBody:
      "Search roles chosen for experienced Canadians, apply without rewriting your history, and hear back from people who wanted your experience in the first place.",
    benefit1Title: "One profile, every application",
    benefit1Body:
      "Fill in your details once. Apply to any role with the same profile - no starting over each time.",
    benefit1ImageAlt: "Easy and convenient job searching",
    benefit2Title: "Roles that come to you",
    benefit2Body:
      "Tell us the work and hours you want. We'll email you new jobs that match.",
    benefit2ImageAlt: "Connected professionals collaborating",
    benefit3Title: "Paid work and volunteering",
    benefit3Body:
      "Full-time, part-time, and volunteer placements from Canadian organisations that want experienced people.",
    benefit3ImageAlt: "Building stronger communities together",

    stepsEyebrow: "Getting started",
    stepsHeadlinePrefix: "Three steps to your",
    stepsHeadlineHighlight: "next role",
    step1Title: "Create your free account",
    step1Body:
      "Sign up in seconds to access job opportunities tailored to your skills and experience.",
    step2Title: "Upload your credentials",
    step2Body:
      "Easily upload your resume and any required certifications to complete your profile.",
    step3Title: "Get matched and notified",
    step3Body:
      "Save a search and we'll email you new matching jobs - no need to keep checking back.",

    advertLabel: "Product research invitation",
    advertLead: "We're building Vetriconn in the open.",
    advertBody: "Tell us what you need from a job board.",
    advertCta: "Take the survey",

    faqEyebrow: "FAQ",
    faqHeadlinePrefix: "Questions,",
    faqHeadlineHighlight: "answered",
    faqSeeAll: "See all FAQs",

    contactEyebrow: "Contact",
    contactHeadlinePrefix: "Talk to a",
    contactHeadlineHighlight: "real person",
    contactBody:
      "Whether you have a question about a listing, need a hand with your account, or want to tell us what's missing - we read every message.",
    contactEmailLabel: "Email",
    contactPhoneLabel: "Phone",
    contactPhoneEnglish: "English",
    contactPhoneFrench: "French",
    contactHours: "Monday to Friday, 9 AM to 6 PM ET",
    contactOfficeLabel: "Office",
    contactOffice: "Ottawa, Ontario",
    contactNameLabel: "Full name",
    contactNamePlaceholder: "Enter your full name",
    contactEmailFieldLabel: "Email",
    contactEmailPlaceholder: "Enter your email address",
    contactMessageLabel: "How can we help you?",
    contactMessagePlaceholder: "Enter your message",
    contactSubmit: "Send message",
    contactSubmitting: "Sending...",
    contactErrorEmpty: "Please fill in all fields.",
    contactErrorEmail: "Please enter a valid email address.",
    contactSuccess: "Thank you! Your message has been sent successfully.",
    contactToastSuccessTitle: "Message sent",
    contactToastSuccessBody:
      "Thank you for contacting us. We'll get back to you soon.",
    contactErrorGeneric: "Failed to send message. Please try again.",
    contactToastErrorTitle: "Couldn't send your message",
  },

  /** The /about page. */
  About: {
    headingPrefix: "About",
    headingBrand: "Vetriconn",
    intro:
      "Strengthening the Canadian workforce by reconnecting retirees and veterans with flexible work, volunteer, and remote opportunities.",
    heroAlt1: "Veteran finding new career",
    heroAlt2: "Retiree at work",
    heroAlt3: "Professional collaboration",

    missionEyebrow: "Our mission",
    missionHeadlinePrefix: "Reconnecting experience",
    missionHeadlineHighlight: "with opportunity",
    missionBody:
      "At Vetriconn, our mission is to strengthen the Canadian workforce and economy by reconnecting Canadian retirees and veterans with flexible work, volunteer, and remote opportunities. We believe in offering renewed purpose, engagement, and community for those transitioning from full-time service into retirement.",
    missionImageAlt: "Community of veterans and retirees",

    commitmentEyebrow: "Our commitment",
    commitmentHeadlinePrefix: "Making workforce re-entry",
    commitmentHeadlineHighlight: "smooth and fulfilling",
    commitmentImageAlt: "Meaningful employment opportunities",
    commitment1:
      "Featuring job postings tailored specifically for retirees and veterans.",
    commitment2:
      "Automating job matches based on individual experience and interests.",
    commitment3:
      "Promoting opportunities for community involvement and volunteer work.",
    commitmentClosing:
      "By helping retirees and veterans find purpose, income, and connection, Vetriconn contributes to closing labour gaps and building a stronger, more inclusive Canadian workforce.",

    benefitsEyebrow: "Why Vetriconn",
    benefitsHeadlinePrefix: "What you get with",
    benefitsHeadlineHighlight: "Vetriconn",
    benefitsBody:
      "Discover how our platform makes finding meaningful opportunities easier, more personalized, and more impactful.",

    ctaHeadlinePrefix: "Ready to",
    ctaHeadlineHighlight: "get started",
    ctaBody:
      "Made for Canadian retirees and veterans looking for purpose, income, and connection on their own terms.",
    ctaButton: "Create your free account",
  },

  /** The /faq page and the home page teaser, which share the question set. */
  Faq: {
    eyebrow: "FAQ",
    headingPrefix: "Frequently",
    headingHighlight: "asked questions",
    intro:
      "Stuck on something? We're here to help with all your questions and answers in one place.",
    stillHaveQuestions: "Still have questions?",
    stillHaveQuestionsBody:
      "Our support team is always happy to help. Reach out by phone or email and we'll get back to you as soon as possible.",
    createAccount: "Create an account",

    /**
     * The eight questions, previously lib/faq-data.ts. Every answer
     * describes what the product actually does today: the copy this
     * replaced promised premium tiers, mentorship, phone support and a 45+
     * age rule, none of which exist, and a FAQ that answers with fiction
     * costs more trust than no FAQ at all. Keep that standard when
     * translating: do not soften an answer into a promise.
     */
    q1: "What is Vetriconn?",
    a1: "Vetriconn is a Canadian job board that connects retirees and veterans with paid work and volunteer opportunities.",
    q2: "Who can use Vetriconn?",
    a2: "Anyone. Vetriconn is built for veterans, retirees, and older adults returning to work, but there is no age requirement - if the roles here fit you, you're welcome.",
    q3: "Is there a cost to use Vetriconn?",
    a3: "No. Searching, applying, and posting jobs are free.",
    q4: "What types of opportunities are available?",
    a4: "Part-time, full-time, contract, and seasonal jobs, plus volunteer roles - remote, hybrid, and on-site.",
    q5: "I haven't worked in years. Can I still apply?",
    a5: "Absolutely. Many employers on Vetriconn value your experience, leadership, and reliability regardless of the gap.",
    q6: "How do job matches work?",
    a6: "Your dashboard recommends jobs based on the job title, industry, and location in your profile, and you can save a search to get new matching jobs by email.",
    q7: "I'm not tech-savvy. Can I still use Vetriconn?",
    a7: "Vetriconn is designed to be simple and readable. If you get stuck, write to us through the contact form and a person will help you.",
    q8: "Can I browse anonymously or hide my profile?",
    a8: "Yes. In your privacy settings you can make your profile visible to everyone, to employers only, or to no one - browsing never requires a visible profile.",
  },

  /**
   * The privacy policy. Written against the code: the collection list
   * matches the data export registry, the retention figures match what the
   * backend enforces, and the analytics section matches the telemetry doc.
   * Where something has not been settled, such as the status of the visitor
   * hash, it says so rather than asserting a position the organisation has
   * not taken. Keep that honesty in translation: do not firm up a hedge.
   *
   * `<b>` and `<cookies>` / `<contact>` are rich-text tags rendered by the
   * page via t.rich(). They must survive translation, in any order the
   * sentence needs.
   */
  Privacy: {
    title: "Privacy policy",
    lastUpdated: "Last updated {date}",
    intro:
      "Vetriconn connects retirees and veterans in Canada with paid work and volunteering. This page explains what we collect, why, who can see it, how long we keep it, and what you can ask us to do with it.",

    collectHeading: "What we collect",
    givenHeading: "Things you give us",
    given1:
      "Your name, email address and password when you create an account. Passwords are stored only as a hash and we cannot read them.",
    given2:
      "Your profile: phone number, location, job title, industry, years of experience and skills.",
    given3: "Files you upload, such as a resume or certificates.",
    given4:
      "Applications you send, drafts you save, jobs you save, searches you save, and entries in your application tracker.",
    given5: "Messages you exchange with employers through the platform.",
    given6: "Anything you post in community areas, and any report you file.",
    given7:
      "Support tickets you open, and whether you agreed to marketing email.",

    automaticHeading: "Things recorded automatically",
    automatic1:
      "Security events on your account: sign-ins, failed sign-ins, sign-outs, password changes and email changes, each with the IP address and browser used. These exist so you and we can tell whether someone else reached your account.",
    automatic2:
      "If you accept analytics, which site you arrived from, any campaign tag in the link, and which pages you open. The <cookies>Cookie Policy</cookies> lists this in full. If you decline, none of it is recorded.",

    whyHeading: "Why we collect it",
    why1:
      "To run the service you asked for: matching you to roles, letting you apply, and letting employers reply.",
    why2: "To keep accounts secure and investigate misuse.",
    why3: "To answer your support requests.",
    why4:
      "To send you email you asked for. Marketing email is separate, optional, and refusing it does not affect your account.",
    why5:
      "To understand where people find us, so we reach more of the people this service exists for. This is the only purpose that depends on your consent.",

    whoHeading: "Who can see it",
    who1:
      "Employers see what you choose to send them. When you apply, that means your application and the profile information attached to it. Your privacy settings control how visible your profile is otherwise.",
    who2:
      "Our support and moderation staff can see your account details and counts of your activity, such as how many applications you have sent. They cannot read your messages or your community posts from the admin console. Reading a conversation requires a moderation action, which is recorded against the person who performed it.",
    who3:
      "Analytics reports are aggregate only and are visible to senior administrators. No report returns an individual row.",
    who4:
      "We do not sell your information, and we do not share it with advertisers.",

    retentionHeading: "How long we keep it",
    retention1: "Your account information: until you delete your account.",
    retention2: "Security events: 180 days, then deleted automatically.",
    retention3: "Analytics: 90 days, then deleted automatically.",
    retention4: "Application drafts you never submit: 90 days.",
    retention5:
      "Data export archives you request: they expire on a short timer, and the download link is single-use.",

    rightsHeading: "Your rights",
    rightsIntro:
      "Under Canadian federal law (PIPEDA) and provincial privacy laws including Quebec's Law 25, you can ask to see what we hold about you, correct it, or have it deleted.",
    rights1:
      "<b>See it.</b> Your account settings include a data export, which produces an archive of everything we hold about you and emails you a link to it.",
    rights2:
      "<b>Correct it.</b> Most of it is editable in your profile and settings directly.",
    rights3:
      "<b>Delete it.</b> You can deactivate your account from settings. Contact us if you want it removed entirely rather than deactivated.",
    rights4:
      "<b>Withdraw consent.</b> Clearing site data in your browser resets your analytics choice and the site will ask again. Marketing email has its own setting and an unsubscribe link in every message.",

    straightHeading: "Things we want to be straight about",
    straight1:
      "<b>Analytics uses a rotating identifier.</b> So that we can count how many separate people visited rather than how many page views happened, each visit carries a short code derived from your account or your network address. It changes every day, so it cannot be used to follow you from one day to the next, and it is not stored alongside your name. Whether that code counts as personal information under Canadian law is a question we have put to a qualified reviewer rather than answered ourselves.",
    straight2:
      "<b>Security logging is not optional.</b> Sign-in events are recorded whether or not you accept analytics, because they exist to protect your account rather than to measure traffic.",
    straight3:
      "<b>Where your data lives.</b> Our servers and database are hosted with providers outside Canada, which means your information may be stored or processed abroad and may be subject to the laws of those countries.",

    changesHeading: "Changes",
    changes1:
      "If we change what we collect or why, we will update this page and its date. If the change needs your consent, we will ask again rather than assume.",

    contactHeading: "Contact",
    contact1:
      "For any request about your information, or to complain about how we have handled it, reach us through the <contact>contact form</contact>. If you are not satisfied with our answer, you can complain to the Office of the Privacy Commissioner of Canada, or to the Commission d'accès à l'information if you are in Quebec.",
  },

  /**
   * The cookie policy. Written for a reader, not a developer: the first
   * version listed storage keys in a monospace table, which is a debugging
   * aid rather than a policy. Still accurate against the code, and the
   * retention figures are the ones the backend enforces.
   */
  Cookies: {
    title: "Cookie policy",
    lastUpdated: "Last updated {date}",
    intro:
      "This policy explains how Vetriconn uses cookies and similar technologies when you visit our website, why we use them, and how you can control them. It forms part of our <privacy>Privacy Policy</privacy>. Please read it alongside that document.",

    whatHeading: "What are cookies?",
    what1:
      "A cookie is a small text file that a website saves on your computer or phone when you visit. It lets the site remember things about you, such as the fact that you are signed in or how you prefer the page to look, so you do not have to set them again on every page.",
    what2:
      "Websites also use similar technologies that work the same way but store information in your browser rather than in a cookie. Where this policy says cookies, it means both.",

    consentHeading: "Your consent",
    consent1:
      "The first time you visit, we ask whether you are willing to accept analytics cookies. Nothing optional is stored until you answer. If you accept, we set the cookies described under Analytics below. If you decline, we do not, and the site works normally without them.",
    consent2:
      "A small number of cookies are necessary for the site to function at all, and these are set whichever answer you give. They are described under Necessary cookies below. We cannot offer the service without them, so they are not part of the choice.",

    withdrawHeading: "Withdrawing your consent",
    withdraw1:
      "You can change your mind at any time by clearing cookies and site data for this site in your browser settings. That removes your saved answer along with everything else, and we will ask again the next time you visit.",

    whyHeading: "Why we use cookies",
    whyIntro: "We use cookies to:",
    why1: "Keep you signed in as you move between pages",
    why2:
      "Remember how you prefer to read the site, such as larger text or higher contrast",
    why3:
      "Remember your answer to this cookie question so you are not asked repeatedly",
    why4:
      "Understand which websites people arrive from, so we know where to reach more veterans and retirees",
    whyClosing:
      "We do not use cookies for advertising. We do not sell what they record, and we do not allow any other company to set cookies through our site.",

    setHeading: "The cookies we set",
    necessaryHeading: "Necessary cookies",
    necessary1:
      "<b>Signing in.</b> When you sign in, we set a cookie that keeps you signed in as you move around the site. It is readable only by our servers, never by scripts running in the page, and it ends when it expires or when you sign out.",
    necessary2:
      "<b>Your reading settings.</b> If you change the text size or contrast, we save that choice so the site looks the same next time. It stays until you clear it.",
    necessary3:
      "<b>Your cookie choice.</b> We save your answer to the question above so we do not ask again on every page. It stays until you clear it.",

    analyticsHeading: "Analytics cookies",
    analytics1:
      "These are set only if you accept. They let us record which website you came from, any campaign tag in the link you followed, and which pages you open, so we can tell which of our efforts actually reach people. One of them simply marks that your visit has already been counted, so the same visit is not recorded twice, and it ends when you close the tab.",
    analytics2:
      "What they record is held for 90 days and then deleted automatically. We do not store your IP address or your browser's identifying string, and where a web address is recorded we keep only the domain, not the full page.",

    disablingHeading: "Disabling cookies",
    disabling1:
      "You can block or delete cookies in your browser settings. Every browser is different, so use its Help menu to find out how. Blocking all cookies affects most websites you visit, not just this one, and on this site it will stop you from being able to sign in and will lose your reading settings.",
    disabling2:
      "If you only want to stop the optional ones, declining when we ask, or clearing this site's data and declining next time, is enough.",

    changesHeading: "Changes to this policy",
    changes1:
      "If we begin using cookies for something not described here, we will update this page and its date, and ask for your consent again where the law requires it.",

    contactHeading: "Contact",
    contact1:
      "If you have a question about this policy or about anything we hold about you, reach us through the <contact>contact form</contact>. Our <privacy>Privacy Policy</privacy> covers information you give us directly, such as your profile and applications.",
  },

  /** The /jobs board: hero, search, results, empty states, pagination. */
  Jobs: {
    heroHeadlineLead: "Find the",
    heroHeadlineUnderline: "right role",
    heroHeadlineFor: "for the",
    heroHeadlineHighlight: "experience you bring",
    heroBody:
      "Browse pre-vetted job opportunities for Canadian veterans and retirees, flexible roles that match your experience, skills, and lifestyle.",
    heroAlt1: "Professional working at desk",
    heroAlt2: "Experienced professional collaborating",
    heroAlt3: "Veteran in professional setting",

    openRolesEyebrow: "Open roles",
    resultsFor: 'Results for "{query}"',
    recentlyPosted: "Recently posted",
    loadFailedShort: "We couldn't load jobs just now.",
    /**
     * A full sentence per branch rather than a count glued to a noun.
     * French agrees the adjective with the number ("1 occasion offerte",
     * "2 occasions offertes") and treats zero as singular, so each language
     * needs to phrase the whole thing.
     */
    opportunityCount:
      "{count, plural, =0 {No opportunities available} one {# opportunity available} other {# opportunities available}}",

    searchPlaceholder: "Search by role, company, or keyword",
    searchAriaLabel: "Search jobs",
    searchSubmit: "Search",
    /** Pay filter on the board, and the badge unpaid listings carry. */
    payFilterAriaLabel: "Filter by pay",
    payFilterAll: "All roles",
    payFilterPaid: "Paid roles",
    payFilterVolunteer: "Volunteer",
    volunteerBadge: "Volunteer, unpaid",
    searchingMore:
      "We're checking more sources for this search. New listings will appear when you refresh, or search again in a moment.",

    listAriaLabel: "Job listings",
    loadingJobs: "Loading jobs",
    /** Used as the accessible name of a whole job card. */
    cardAriaLabel: "{role} at {company}",
    /** Shown on a card when the listing states no location. */
    locationFallback: "Canada",

    emptyLoadFailed: "We couldn't load jobs right now",
    emptyLoadFailedBody:
      "Something went wrong on our end. Please try again in a moment.",
    emptyNoMatch: 'No jobs match "{query}"',
    emptyNoMatchBody:
      "Try a different word, or browse everything that's open.",
    emptyNone: "No jobs available right now",
    emptyNoneBody:
      "Check back soon, new opportunities are posted regularly.",
    browseAll: "Browse all jobs",

    paginationAriaLabel: "Job list pages",
    previous: "Previous",
    next: "Next",
    pageOf: "Page {page} of {total}",

    ctaHeading: "Ready to take the next step?",
    ctaBody:
      "Create your free Vetriconn account to access full job details, save listings, and apply with one click.",
    alreadyHaveAccount: "Already have an account?",
  },

  /** A single job listing. The employer's own words are never translated. */
  JobDetail: {
    notFoundTitle: "Job not found",
    notFoundBody:
      "This listing is no longer available. Postings come down when they are filled or expire.",
    backToJobs: "Browse open jobs",
    metaNotFoundTitle: "Job not found",
    metaNotFoundDescription:
      "The job you're looking for doesn't exist or has been removed.",
  },

  /**
   * The public events list: hero, filters, cards, empty states, pagination.
   *
   * The category and format names are here rather than beside the codes in
   * lib/event-fields.ts, which holds only the key each code maps to. A
   * category is a word a reader sees, so it is copy, and copy lives in the
   * catalogue; the admin console reads the codes back as English by
   * de-slugging them, so there is no second list of these words anywhere.
   */
  Events: {
    heroEyebrow: "What is on",
    heroHeadlineLead: "Events for people who",
    heroHeadlineUnderline: "served and worked",
    heroBody:
      "Career fairs, workshops, commemorations and volunteering days across Canada. Some are in a hall down the road, some you can join from your kitchen table.",

    upcomingHeading: "Coming up",
    pastHeading: "Already happened",
    eventCount:
      "{count, plural, =0 {No events} one {# event} other {# events}}",
    loadFailedShort: "Events could not be loaded",
    loadingEvents: "Loading events",
    listAriaLabel: "Events",

    filterWhen: "Show",
    filterCategory: "Category",
    filterFormat: "Format",
    filterProvince: "Province",
    filterAny: "Any",
    filtersToggle: "Filters",
    filtersApplied:
      "{count, plural, one {# filter applied} other {# filters applied}}",
    clearFilters: "Clear all filters",
    cityPlaceholder: "Search by city",
    cityAriaLabel: "Search events by city",
    searchSubmit: "Search",

    whenUpcoming: "Coming up",
    whenPast: "Already happened",
    whenAll: "All events",

    categoryCareerFair: "Career fair",
    categoryNetworking: "Networking",
    categoryWorkshop: "Workshop",
    categoryCommunity: "Community",
    categoryCommemoration: "Commemoration",
    categoryVolunteering: "Volunteering",
    categoryOther: "Other",

    formatInPerson: "In person",
    formatVirtual: "Online",
    formatHybrid: "In person and online",

    /*
      The word between a start time and an end time, and never a dash: a dash
      between two times is read aloud as nothing, so a screen reader
      announces "6:00 p.m. 9:00 p.m.".
    */
    timeSeparator: "to",

    emptyNone: "No events on the calendar yet",
    emptyNoneBody:
      "Nothing has been announced yet. New events are added as they are confirmed, so it is worth checking back.",
    emptyNoMatch: "No events match those filters",
    emptyNoMatchBody:
      "Try a wider category, another province, or clear the filters to see everything coming up.",
    emptyLoadFailed: "Events could not be loaded",
    emptyLoadFailedBody:
      "Something went wrong on our side. Trying again in a moment usually fixes it.",
    browseAll: "See all events",

    previous: "Previous",
    next: "Next",
    pageOf: "Page {page} of {total}",
    paginationAriaLabel: "Events pagination",

    ctaHeading: "Looking for work as well?",
    ctaBody:
      "The job board carries part-time, full-time and volunteer roles for retirees and veterans across Canada.",
  },

  /** One event's page, including the states where it is off or over. */
  EventDetail: {
    notFoundTitle: "Event not found",
    notFoundBody:
      "This event is no longer listed. It may have been removed, or the link may be wrong.",
    backToEvents: "Back to events",
    seeAllEvents: "See all events",
    breadcrumbLabel: "Breadcrumb",
    breadcrumbEvents: "Events",
    detailsLabel: "Event details",
    metaNotFoundTitle: "Event not found",
    metaNotFoundDescription:
      "The event you are looking for does not exist or has been removed.",

    whenHeading: "When",
    whereHeading: "Where",
    organizerHeading: "Organized by",
    /*
      Said plainly on the page, because the times above are the event's own
      and not the reader's. Somebody reading this three time zones away has
      no other way to know that, and a quiet assumption either way is how
      people arrive three hours early.
    */
    timeZoneNote: "All times are {zone}, the event's own time zone.",
    aboutHeading: "About this event",
    onlineOnly: "Online",

    registerCta: "Register",
    joinCta: "Join online",

    cancelledTitle: "This event has been cancelled",
    cancelledBody:
      "The organizer has called it off. This page stays up so anyone holding a link knows not to turn up.",
    cancelledWithReason: "The organizer has called it off: {reason}",
    pastNotice:
      "This event has already taken place. It stays on the site as a record of what was on.",
  },

  /**
   * The public news list.
   *
   * The headlines themselves are NOT in here and cannot be: they arrive from
   * the Canada.ca feeds as written. Everything around them is, including
   * `languageNote`, which tells the reader in their own language that the
   * headlines are not. See app/[locale]/news/page.tsx for the lang marking
   * that goes with it.
   */
  News: {
    heroEyebrow: "In the news",
    heroHeadlineLead: "Announcements from",
    heroHeadlineUnderline: "federal departments",
    heroBody:
      "Releases from Veterans Affairs Canada, National Defence and the Government of Canada's seniors desk. Each headline links to the department's own page, where the full release is.",

    /*
      Rendered only where the page is not in the headlines' own language,
      which today means /fr/news. The English value is never shown on the
      English page and is here because it is the sentence the French one
      translates.

      It used to do two jobs, crediting the source as well, and was shown on
      both pages. The credit is carried by the hero and by the publisher on
      every card, so on the English page this was a third telling of it. What
      only this line can say is the language.

      It names the feeds, not the departments, as the reason. The departments
      publish every release in French as well; the headlines here are English
      because the English Canada.ca feeds are the ones this site reads. An
      earlier wording said the departments publish them in English, which a
      French reader would rightly take as untrue. It promises nothing about
      French feeds either: whether to fetch them is still undecided.
    */
    languageNote: "These headlines come from the English Canada.ca news feeds.",

    heading: "Latest headlines",
    newsCount:
      "{count, plural, =0 {No headlines} one {# headline} other {# headlines}}",
    loadFailed: "Headlines could not be loaded",
    loadFailedBody:
      "Something went wrong on our side. Trying again in a moment usually fixes it.",
    loadingNews: "Loading headlines",
    listAriaLabel: "News headlines",

    filterCategory: "Topic",
    filterAll: "All topics",
    categoryVeterans: "Veterans Affairs",
    categoryDefence: "National Defence",
    categorySeniors: "Seniors",

    /*
      Names for the two facts under each headline, for screen readers only.
      A sighted reader gets an icon beside each; these are what the icons
      stand for.
    */
    publishedByLabel: "Published by",
    publishedOnLabel: "Published on",
    /*
      Appended to every headline link, for screen readers only.

      A link that opens a new tab without saying so strands anybody navigating
      by keyboard or screen reader. It is a suffix inside the link rather than
      an aria-label on it, because an aria-label would replace the headline,
      and the headline is the one piece of text on this page that has to be
      announced as English inside a French document. Marking the language of
      part of a string is something only real elements can do.
    */
    opensInNewTab: "opens in a new tab",

    emptyNone: "No headlines yet",
    emptyNoneBody:
      "The feeds are checked every few hours. Nothing has come through yet, so it is worth looking again later.",
    emptyNoMatch: "No headlines on that topic",
    emptyNoMatchBody:
      "Nothing has been published under this topic recently. Try another topic, or see everything.",
    browseAll: "See all headlines",

    previous: "Previous",
    next: "Next",
    pageOf: "Page {page} of {total}",
    paginationAriaLabel: "News pagination",

    ctaHeading: "Looking for work?",
    ctaBody:
      "Part-time, full-time and volunteer roles for retirees and veterans are waiting on the board.",
  },

  /**
   * The community hub at /community.
   *
   * Events and news are the social half of the product and were each a
   * top-level nav item competing with the job board. This page is where that
   * half lives. It does not own their URLs: the grouping is navigation, not
   * routing.
   */
  Community: {
    heroEyebrow: "Community",
    heroHeadlineLead: "More than",
    heroHeadlineUnderline: "a job board",
    /*
      One sentence, and not a list of what is below. It used to open by
      naming events, news and a place to talk, which the three boxes under it
      then said again one at a time.
    */
    heroBody:
      "The parts of Vetriconn that are not about applying for anything.",

    sectionsAriaLabel: "Community sections",

    eventsTitle: "Events",
    /*
      Short on purpose. It names the kinds of event, because that is what
      tells a reader on the hub what "Events" means here, and leaves the rest
      (across Canada, the hall down the road, the kitchen table) to the
      events page's own hero.
    */
    eventsBody:
      "Career fairs, workshops, commemorations and volunteering days, in person and online.",
    eventsCta: "See what is on",

    newsTitle: "News",
    newsBody: "Federal headlines on veterans, defence and seniors.",
    newsCta: "Read the headlines",

    /*
      The small label above the one live line each card carries. Plain names
      for what the line is, so a reader does not have to work out whether the
      title under it is an event or an article.
    */
    nextEventLabel: "Next event",
    latestHeadlineLabel: "Latest headline",

    soonTitle: "A place to talk, soon",
    soonBody:
      "Somewhere to share advice and swap stories with other members. It is still being built.",
  },

  /**
   * The terms of service page.
   *
   * Only the chrome is here. The contract itself lives in
   * lib/terms-content.ts and is English-only: it is the document VetriConn
   * supplied, transcribed as given, and translating a binding agreement is
   * a job for a legal translator rather than for this catalogue. A
   * mistranslated clause changes what a reader agreed to.
   *
   * `englishOnlyNotice` is shown above the contract on every locale other
   * than English, and says plainly that the English text governs. When a
   * professionally translated French document exists, add it to
   * lib/terms-content.ts and drop the notice.
   */
  Terms: {
    title: "Terms and conditions",
    effectiveAndUpdated: "Effective {effective}. Last updated {updated}.",
    intro1:
      "These terms apply to everyone who uses Vetriconn. Sections A, B and C cover job seekers, employers and publishers in turn, so most readers need the one that describes them plus Section D, which applies to everybody. Where a section specific to you conflicts with Section D, your section takes precedence.",
    intro2:
      "Two companion documents are referred to throughout and form part of what you agree to: the <privacy>Privacy Policy</privacy> and the <cookies>Cookie Policy</cookies>.",
    contentsHeading: "Contents",
    onThisPage: "On this page",
    englishOnlyNotice:
      "The terms below are shown in English. This is the legal text as supplied, and the English version is the one that governs. If you would like help understanding these terms, reach us through the contact form and a person will go through them with you.",
    footerQuestions:
      "Questions about these terms can go through the <contact>contact form</contact>. If you need help reading this page with assistive technology, call us on <phone>1-647-889-9542</phone> or email <email>accessibility@VetriConn.com</email>.",
  },

  /**
   * Sign in, password reset, and the sign-up wizard.
   *
   * The password rules are spelled out one per message rather than as a
   * single "must contain uppercase, lowercase, a number and a symbol"
   * sentence, because that is how they are checked and how they are shown:
   * the reader sees the one rule they broke.
   */
  Auth: {
    // Sign in
    /**
     * One rich string rather than three keys around a highlighted word.
     * French puts the brand at the end ("Bon retour dans la communaute
     * Vetriconn"), and three positional fragments would have forced the
     * English order on it.
     */
    signInAside: "Welcome back to the <brand>Vetriconn</brand> community",
    signInHeading: "Welcome back",
    signInBody: "Sign in to continue to your account and find opportunities.",
    sessionExpired: "Your session expired. Please sign in again to continue.",
    unverifiedNotice:
      "Your email address isn't verified yet. Check your inbox for the verification link, or we can send a new one.",
    resendSent: "Sent. Check your inbox (and your spam folder).",
    resendSending: "Sending...",
    resend: "Resend verification email",
    resendFailedTitle: "Couldn't resend the email",
    resendFailedBody: "Please try again in a moment.",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    emailHelperSignIn: "Use the email you registered with.",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter your password",
    forgotPassword: "Forgot password?",
    rememberMe: "Remember me on this device",
    signingIn: "Signing in...",
    signInSubmit: "Sign in",
    newHere: "New to Vetriconn?",
    createFreeAccount: "Create a free account",
    createFreeAccountNote: "It only takes a few minutes to get started",
    trustSecure: "Secure login",
    trustPrivacy: "Privacy protected",
    checkDetailsTitle: "Check your details",
    checkDetailsBody: "Please fix the errors and try again",
    loginFailedTitle: "Sign-in failed",
    loginFailedBody: "Sign-in failed",

    // Forgot password
    forgotHeading: "Forgot your password?",
    forgotBody:
      "Enter your account email and we'll send you a link to set a new one.",
    forgotEmailHelper: "Use the same email you sign in with.",
    forgotEmailEmpty: "Enter the email you sign in with.",
    forgotEmailInvalid: "That doesn't look like a valid email address.",
    forgotSending: "Sending...",
    forgotSubmit: "Send reset link",
    forgotSentHeadingInbox: "Check your inbox",
    /** <address> is the emphasis tag; {email} is the value. */
    forgotSentBody:
      "If an account exists for <address>{email}</address>, we've sent a link to reset your password. It expires in one hour.",
    forgotSentSpam: "Nothing yet? Check your spam folder before trying again.",
    backToSignIn: "Back to sign in",
    useDifferentEmail: "Use a different email",
    forgotToastTitle: "Request processed",
    forgotToastBody:
      "If an account exists with this email, a reset link is on its way.",
    forgotFailedTitle: "Request failed",
    forgotFailedBody: "Please try again in a moment.",

    // Reset password
    resetHeading: "Reset your password",
    resetBody: "Enter a new secure password for your account.",
    resetInvalidLink: "This reset link is invalid. Please request a new one.",
    resetSuccessInline: "Password reset successful. Redirecting to sign in...",
    newPasswordLabel: "New password",
    newPasswordPlaceholder: "Enter your new password",
    confirmPasswordLabel: "Confirm new password",
    confirmPasswordPlaceholder: "Re-enter your new password",
    resetting: "Resetting...",
    resetSubmit: "Reset password",
    resetToastTitle: "Password reset",
    resetToastBody: "Your password has been reset. You can now sign in.",
    resetFailedTitle: "Couldn't reset your password",
    resetFailedGeneric: "Unable to reset password",

    // Password rules, one per broken rule
    pwTooShort: "Password must be at least 8 characters",
    pwNeedsUpper: "Password needs one uppercase letter",
    pwNeedsLower: "Password needs one lowercase letter",
    pwNeedsNumber: "Password needs one number",
    pwMismatch: "Passwords do not match",
  },

  /**
   * The sign-up wizard: the shell, the four steps, and the verification
   * screen that ends it.
   *
   * `regionProvince` / `regionState` / `regionProvinceOrState` are picked by
   * lib/regions.ts (regionLabelKeyFor) rather than branched on here, so the
   * dashboard's English-only version of the same label and this one cannot
   * disagree about which country gets which word.
   */
  Signup: {
    aside: "Join the <brand>Vetriconn</brand> community",
    alreadyHaveAccount: "Already have an account?",
    agreeTo:
      "By signing up, you agree to our <terms>Terms and conditions</terms> and <privacy>Privacy policy</privacy>",

    // Wizard chrome
    stepOf: "Step {current} of {total}: {name}",
    back: "Back",
    continueLabel: "Continue",
    skipForNow: "Skip for now",

    // Step 1
    step1Title: "Create your account",
    step1Subtitle: "Your information is safe and secure with us",
    fullName: "Full name",
    fullNamePlaceholder: "Enter your full name",
    emailAddress: "Email address",
    emailAddressPlaceholder: "Enter your email address",
    emailTaken: "An account with this email already exists",
    password: "Password",
    passwordPlaceholder: "Create a password",
    confirmPassword: "Confirm password",
    confirmPasswordPlaceholder: "Confirm your password",

    marketingOptIn:
      "Email me occasional news about Vetriconn and hiring in Canada.",
    marketingOptInNote:
      "Optional. You'll still get messages about your applications, postings and account either way, and you can stop these any time.",
    // Step 2
    step2Title: "How can employers reach you?",
    step2Subtitle: "This helps us connect you with opportunities near you.",
    phoneNumber: "Phone number",
    phoneHelper:
      "Employers may use this to contact you about opportunities.",
    regionProvince: "Province",
    regionState: "State",
    regionProvinceOrState: "Province or state",
    /** {region} is the label above, lower-cased by the caller. */
    regionPlaceholder: "Select your {region}",
    regionOptional: "Optional",
    city: "City",
    cityPlaceholder: "Enter your city",

    // Step 3
    step3Title: "Share your work experience",
    step3Subtitle:
      "This helps us find the right opportunities for you. You can always update this later.",
    jobTitle: "Most recent job title",
    jobTitlePlaceholder: "E.g. Registered nurse, Retail manager",
    industry: "Skill area or industry",
    industryPlaceholder: "Select your industry",
    industryHelper: "What area do you have the most experience in?",
    yearsOfExperience: "Years of experience",
    yearsOfExperiencePlaceholder: "Select your experience level",

    // Submission
    createFailedTitle: "Couldn't create your account",
    createFailedBody: "Please check your information and try again.",
    unexpectedTitle: "Something went wrong",
    unexpectedBody: "An unexpected error occurred. Please try again.",

    // Step 4, email verification
    verifyHeading: "Verify your email to finish signing up",
    verifySentTo: "We've sent a verification link to <address>{email}</address>",
    verifySentToFallback: "We've sent a verification link to your email address",
    verifyPoint1:
      "Click the verification link in your email to create and activate your account",
    verifyPoint2: "Check your spam folder if you don't see it in your inbox",
    verifyPoint3: "The link expires after 24 hours",
    verifyPoint4: "You'll be automatically redirected once verified",
    notReceived: "Didn't receive the email?",
    maxAttempts:
      "Maximum resend attempts reached. Please contact <support>support</support> for assistance.",
    resendAvailableIn: "Resend available in <time>{time}</time>",
    attempts: "Attempts: {used}/{max}",
    resending: "Sending...",
    resendVerification: "Resend verification email",
    alreadyVerified: "Already verified? Continue to sign in",
    needHelp: "Need help? Contact our <support>support team</support>",
    verifiedTitle: "Email verified",
    verifiedBody: "Redirecting you to sign in...",
    tooManyTitle: "Too many attempts",
    tooManyBody:
      "You've reached the maximum resend limit. Please contact support if you need help.",
    resentTitle: "Email sent",
    resentBody: "Verification email has been resent. Please check your inbox.",
    resendFailedTitle: "Couldn't resend the email",
    resendFailedBody: "Please try again in a few moments.",
  },

  /**
   * The cookie notice. Public chrome: it renders on every page in both
   * trees, so it is translated like the header and footer rather than left
   * in English on a French page, which is where it stood out most.
   */
  CookieConsent: {
    title: "We use cookies",
    body:
      "Some keep you signed in and remember your reading settings. Others let us see which site you came from, so we know where to reach more veterans and retirees. Read our <policy>Cookie Policy</policy>.",
    necessaryTitle: "Strictly necessary",
    necessaryBody:
      "Your sign-in session, your text size and contrast settings, and this choice. The site cannot work without them.",
    alwaysActive: "Always active",
    analyticsTitle: "Analytics",
    analyticsBody:
      "Which site you arrived from and which pages you open. Kept 90 days, never sold, no third party.",
    allowAnalytics: "Allow analytics",
    managePreferences: "Manage preferences",
    savePreferences: "Save preferences",
    decline: "Decline",
    accept: "Accept",
  },

  /** The 404 page and the route error boundary. */
  Errors: {
    notFoundHeading: "Page not found",
    notFoundBody:
      "Sorry, the page you're looking for doesn't exist or has been moved.",
    goHome: "Go home",
    goBack: "Go back",
    errorHeading: "Something went wrong",
    errorBody:
      "The page hit a problem on our side. Your data is safe - trying again usually fixes it.",
    tryAgain: "Try again",
  },
};

export default en;

/**
 * The shape every other catalogue must satisfy. messages/fr.ts declares
 * itself as this type, so a key missing from French is a type error.
 *
 * Deliberately not `as const` on the object above: that would make every
 * value a string literal type and French would have to repeat the English
 * wording to type-check. Widened to `string`, the type constrains the keys
 * and the nesting, which is the part that has to match.
 */
export type Messages = typeof en;
