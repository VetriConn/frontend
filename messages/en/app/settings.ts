/** Account settings, data export, two-step dialogs, account-ready screens and the tour. */
const messages = {
  showPassword: "Show password",
  hidePassword: "Hide password",
  cancel: "Cancel",
  close: "Close",
  account: {
    title: "Account settings",
    intro: "Manage your account preferences, security, and privacy settings.",
    saveFailedTitle: "Couldn't save your changes",
    saveFailedBody: "Please try again in a moment.",
    selectPlaceholder: "Select...",
    info: {
      title: "Account Information",
      subtitle: "Your sign-in email and profile link.",
      email: "Email Address",
      emailHelp:
        "Your email is used to sign in and cannot be changed here. Contact support if you need to update it.",
      editProfile: "Edit Public Profile",
    },
    language: {
      title: "Language",
      subtitle: "The language Vetriconn is shown in.",
    },
    security: {
      title: "Password & Security",
      subtitle:
        "Keep your account safe with a strong password and extra protection.",
      changeHeading: "Change Your Password",
      changeBody:
        "We recommend updating your password every few months, or if you think someone else might know it.",
      changeButton: "Change Password",
      twoStepHeading: "Two-Step Verification",
      twoStepOn: "On",
      twoStepBody:
        "Pair an authenticator app like 1Password or Google Authenticator. We'll ask for a 6-digit code each time you sign in.",
      twoStepToggle: "Two-step verification",
    },
    jobs: {
      title: "Job Preferences",
      subtitle: "Help us find jobs that match what you're looking for.",
      status: "Job-Seeking Status",
      statusHint:
        "Let employers know your availability. This badge is shown on your profile.",
      workType: "Preferred Work Type",
      workTypeHint: "Choose how you'd prefer to work.",
      workTypes: {
        remote: "Remote (work from home)",
        "on-site": "On-site (in person)",
        hybrid: "Hybrid (mix of both)",
        "no-preference": "No preference",
      },
      location: "Preferred Location",
      locationHint: "Where are you willing to work or travel to?",
      locations: {
        "within-10": "Within 10 miles of my home",
        "within-25": "Within 25 miles of my home",
        "within-50": "Within 50 miles of my home",
        anywhere: "Anywhere / Willing to relocate",
      },
      experience: "Experience Level",
      experienceHint: "This helps match you with appropriate positions.",
      experienceLevels: {
        entry: "Entry Level (0 to 2 years)",
        mid: "Mid Level (3 to 7 years)",
        senior: "Senior Level (extensive experience)",
        executive: "Executive / Leadership",
      },
    },
    notifications: {
      title: "Notification Preferences",
      subtitle: "Choose which emails and alerts you'd like to receive.",
      emailTitle: "Email Notifications",
      emailBody:
        "Receive important updates about your account and applications.",
      emailToggle: "Email notifications",
      jobAlertsTitle: "Job Alerts",
      jobAlertsBody: "Get notified when new jobs match your preferences.",
      jobAlertsToggle: "Job alerts",
      decisionsTitle: "Application Approved/Rejected",
      decisionsBody:
        "Get notified when your applications are reviewed and their status changes.",
      decisionsToggle: "Application decisions",
      postsTitle: "Your job posts",
      postsBody: "Get notified when a job you posted is approved or rejected.",
      applicantsTitle: "New applicants",
      applicantsBody: "Get notified when someone applies to a job you posted.",
      messagesTitle: "Messages",
      messagesBody:
        "Get notified when you receive a new message from an employer.",
      communityTitle: "Community Updates",
      communityBody: "Stay informed about community events and discussions.",
      communityToggle: "Community updates",
      marketingTitle: "Marketing Email",
      marketingBody:
        "Occasional news about Vetriconn and hiring in Canada. Off unless you turn it on, and turning it off stops it immediately. It doesn't affect messages about your applications, postings or account.",
      marketingToggle: "Marketing email",
    },
    accessibility: {
      title: "Accessibility Preferences",
      subtitle:
        "Customize how the platform looks and feels to make it easier for you to use.",
      textSize: "Text Size",
      textSizeHint: "Choose a text size that's comfortable for you to read.",
      sizes: {
        normal: "Normal",
        large: "Large",
        "extra-large": "Extra Large",
      },
      contrastTitle: "High Contrast Mode",
      contrastBody:
        "Makes text easier to read by increasing the contrast between text and backgrounds.",
      contrastToggle: "High contrast mode",
      tourTitle: "Dashboard tour",
      tourBody:
        "A short walkthrough of where everything is. You can watch it as many times as you like.",
      tourButton: "Show me around",
    },
    privacy: {
      title: "Privacy & Data",
      subtitle:
        "Control who can see your profile and manage your personal data.",
      visibility: "Profile Visibility",
      visibilityHint: "Choose who can see your profile information.",
      visibilityOptions: {
        everyone: "Everyone - Anyone on the platform can see my profile",
        "employers-only":
          "Employers Only - Only verified employers can see my profile",
        private: "Private - Only I can see my profile",
      },
      deactivateHeading: "Deactivate Account",
      deactivateBody:
        "If you no longer wish to use this platform, you can deactivate your account. Your data will be saved for 30 days in case you change your mind.",
      deactivateButton: "Deactivate My Account",
    },
  },
  password: {
    setTitle: "Set your password",
    changeTitle: "Change Password",
    setSubtitle: "Your temporary password works only for this",
    changeSubtitle: "Keep your account secure",
    updatedTitle: "Password Updated",
    updatedBody: "Your password has been changed successfully.",
    current: "Current Password",
    currentPlaceholder: "Enter your current password",
    next: "New Password",
    nextPlaceholder: "Enter your new password",
    confirm: "Confirm New Password",
    confirmPlaceholder: "Re-enter your new password",
    rules: {
      pwTooShort: "At least 8 characters",
      pwNeedsUpper: "One uppercase letter",
      pwNeedsLower: "One lowercase letter",
      pwNeedsNumber: "One number",
    },
    mismatch: "Passwords do not match.",
    match: "Passwords match",
    updating: "Updating...",
    submit: "Update Password",
    failed: "Failed to change password. Please try again.",
  },
  deactivate: {
    title: "Deactivate Account",
    subtitle: "This action cannot be easily undone",
    warning: "<strong>Warning:</strong> Deactivating your account will:",
    removeProfile: "Remove your profile from employer searches",
    cancelApplications: "Cancel all active job applications",
    deleteSaved: "Delete your saved jobs and searches",
    retention:
      "Your data will be retained for 30 days, after which it will be permanently deleted.",
    confirmPassword: "Confirm your password",
    passwordPlaceholder: "Enter your current password",
    /** The word the reader types to confirm. */
    confirmWord: "DEACTIVATE",
    typeToConfirm: "Type <word>{word}</word> to confirm",
    working: "Deactivating...",
    submit: "Deactivate Account",
    failed:
      "Failed to deactivate account. Please try again or contact support.",
  },
  dataExport: {
    heading: "Download Your Data",
    body: "A complete archive of your account. It covers your profile, applications, postings, messages, uploaded files and account activity, with an offline page for reading it. It contains other people's messages and applications as well as your own, so keep it somewhere private.",
    requestedTitle: "Archive requested",
    requestFailedTitle: "Couldn't request your archive",
    requestFailedBody: "Something went wrong. Please try again.",
    buildingTitle: "Putting your archive together",
    buildingBody:
      "This usually takes a few minutes. We'll email you when it's ready. You don't need to stay on this page.",
    readyTitle: "Your archive is ready",
    availableUntil: "available until {date}",
    omitted:
      "{count, plural, one {# file} other {# files}} could not be included. The archive's README lists which, and why.",
    sizes: {
      bytes: "{value} B",
      kilobytes: "{value} KB",
      megabytes: "{value} MB",
      gigabytes: "{value} GB",
    },
    failedTitle: "We couldn't build your archive",
    failedBody:
      "Your data is untouched. This was a problem on our side. Try again, and contact support if it fails twice.",
    expired:
      "Your last archive has expired and been deleted. Request a new one whenever you need it.",
    download: "Download archive",
    requesting: "Requesting…",
    requestNew: "Request a new one",
    tryAgain: "Try again",
    request: "Request your archive",
  },
  twoStepDisable: {
    title: "Turn off two-step verification?",
    subtitle: "You'll only need your password to sign in.",
    warning:
      "Removing two-step verification weakens your account security. Only do this if you understand the risk.",
    password: "Confirm your password",
    code: "Code from your authenticator app",
    passwordMissing: "Enter your password to continue.",
    codeMissing: "Enter the 6-digit code from your authenticator app.",
    successTitle: "Two-step verification turned off",
    successBody:
      "For your security you will be asked to sign in again. Re-enable it any time from settings.",
    failed: "Couldn't disable two-step verification.",
    working: "Turning off…",
    submit: "Turn off two-step",
  },
  twoStepSetup: {
    title: "Set up two-step verification",
    stepScan: "Step 1 of 3 - Scan the QR code",
    stepVerify: "Step 2 of 3 - Verify the code",
    stepRecovery: "Step 3 of 3 - Save recovery codes",
    preparing: "Preparing setup…",
    allSet: "All set",
    startFailed: "Couldn't start setup.",
    copyFailed: "Couldn't copy to clipboard",
    codeMissing: "Enter the 6-digit code from your authenticator app.",
    verifyFailed: "Verification failed.",
    successTitle: "Two-step verification on",
    successBody: "You'll be asked for a code next time you sign in.",
    scanBody:
      "Open an authenticator app like 1Password, Google Authenticator, or Authy and scan this QR code.",
    qrAlt: "Two-factor QR code",
    manualKey: "Can't scan? Enter this key manually",
    copy: "Copy",
    copied: "Copied",
    verifyBody:
      "Enter the 6-digit code from your authenticator app to confirm setup.",
    refreshHint:
      "Codes refresh every 30 seconds. If a code doesn't work, wait for a new one.",
    saveTitle: "Save your recovery codes now",
    saveBody:
      "These codes let you sign in if you lose access to your authenticator app. They're shown only once.",
    copyAll: "Copy all",
    download: "Download .txt",
    scanned: "I've scanned it",
    back: "Back",
    verifying: "Verifying…",
    verify: "Verify and continue",
    storeHint: "Store these somewhere safe before continuing.",
    done: "Done",
  },
  emailVerification: {
    verifyingTitle: "Verifying Your Email",
    verifyingBody: "Please wait while we verify your email address...",
    failedTitle: "Verification Failed",
    failedBody: "Verification failed. The link may be expired or invalid.",
    errored: "An error occurred during verification. Please try again.",
    noToken: "Invalid verification link. No token provided.",
    signUpAgain: "Sign Up Again",
    goToSignIn: "Go to Sign In",
  },
  accountReady: {
    titleNamed: "You're all set, {name}!",
    title: "You're all set to get started!",
    body: "Your email is verified and your account is ready.",
    nextHeading: "You can now",
    browse: "Browse roles matched to your experience",
    message: "Message the people hiring, directly",
    profile: "Build a profile that speaks for you",
    signIn: "Sign in to your account",
    countdown:
      "Taking you there in {count, plural, one {# second} other {# seconds}}…",
  },
  tour: {
    stepOf: "Step {current} of {total}",
    announcement: "Step {current} of {total}. {title}. {body}",
    skip: "Skip",
    back: "Back",
    next: "Next",
    done: "Done",
    waiting: "Waiting for you",
    steps: {
      welcome: {
        title: "Welcome to your dashboard",
        body: "One account does everything here. You can apply for jobs and post them, so there is nothing else to set up.",
      },
      "open-menu": {
        title: "Open the menu",
        body: "On a small screen everything lives behind this button. Tap it to carry on, and it will stay open for the rest of this tour.",
      },
      "find-jobs": {
        title: "Find Jobs",
        body: "Search and browse openings from here. Anything worth a second look can be saved, and your saved searches sit in the same menu.",
      },
      postings: {
        title: "My Postings",
        body: "Post a job and see who has applied. This is the same account you apply with, so you do not need a separate employer login.",
      },
      inbox: {
        title: "Inbox",
        body: "Messages with employers, and with people who apply to you, all arrive here. You will get a notification when something new lands.",
      },
      companies: {
        title: "Companies",
        body: "Your company page and the people on your team. This only appears once your account belongs to a company.",
      },
      account: {
        title: "Your profile and settings",
        body: "Your profile is what helps employers find you, so it is worth filling in. Settings is also where you change the text size, and where you can start this tour again.",
      },
      "co-companies": {
        title: "Your companies",
        body: "Everything about the company lives here: its public page, its details, and the people on the team.",
      },
      "co-postings": {
        title: "Posting as the company",
        body: "Jobs you post are shown under the company name once it is approved. Drafts stay private until you publish them.",
      },
      "co-applicants": {
        title: "Who has applied",
        body: "Applicants for every company posting are in this menu. Anyone on the team with the right role can review them.",
      },
    },
  },
};

export default messages;
