import { z } from "zod";

/**
 * The password rule, once. The server's is validators/password.ts in the
 * backend: eight characters, an uppercase letter, a lowercase letter and a
 * number. No special character: that rule was dropped in 2026-01, and the
 * reset page and settings kept asking for one, so a password that signup
 * accepted could not be typed into either.
 */
export type PasswordRuleKey =
  | "pwTooShort"
  | "pwNeedsUpper"
  | "pwNeedsLower"
  | "pwNeedsNumber";

export const PASSWORD_RULES: ReadonlyArray<{
  /** Key in the Auth namespace of the message catalogues. */
  key: PasswordRuleKey;
  label: string;
  message: string;
  test: (password: string) => boolean;
}> = [
  {
    key: "pwTooShort",
    label: "At least 8 characters",
    message: "Password must be at least 8 characters",
    test: (p) => p.length >= 8,
  },
  {
    key: "pwNeedsUpper",
    label: "One uppercase letter",
    message: "Password must contain at least one uppercase letter",
    test: (p) => /[A-Z]/.test(p),
  },
  {
    key: "pwNeedsLower",
    label: "One lowercase letter",
    message: "Password must contain at least one lowercase letter",
    test: (p) => /[a-z]/.test(p),
  },
  {
    key: "pwNeedsNumber",
    label: "One number",
    message: "Password must contain at least one number",
    test: (p) => /[0-9]/.test(p),
  },
];

/** The first rule a password breaks, as a message, or null when it passes. */
export function passwordProblem(password: string): string | null {
  return PASSWORD_RULES.find((rule) => !rule.test(password))?.message ?? null;
}

/**
 * The same first broken rule, as a catalogue key instead of an English
 * sentence, for the screens under app/[locale]. Driven by the one table
 * above, so the translated copy and the English copy cannot drift apart or
 * disagree about what the server will accept.
 */
export function passwordProblemKey(password: string): PasswordRuleKey | null {
  return PASSWORD_RULES.find((rule) => !rule.test(password))?.key ?? null;
}

/**
 * Schema messages with a twin in the Auth namespace, for the translated
 * screens. A message without one is shown as it is.
 */
type AuthValidationKey =
  | "pwMismatch"
  | "emailInvalid"
  | "passwordRequired"
  | "fullNameRequired"
  | "nameTooShort"
  | PasswordRuleKey;

const AUTH_KEY_BY_MESSAGE: Partial<Record<string, AuthValidationKey>> = {
  "Passwords do not match": "pwMismatch",
  "Please enter a valid email address": "emailInvalid",
  "Password is required": "passwordRequired",
  "Full name is required": "fullNameRequired",
  "Name must be at least 2 characters": "nameTooShort",
  ...Object.fromEntries(PASSWORD_RULES.map((rule) => [rule.message, rule.key])),
};

export function localizedValidationMessage(
  t: (key: AuthValidationKey) => string,
  message: string,
): string {
  const key = AUTH_KEY_BY_MESSAGE[message];
  return key ? t(key) : message;
}

// Password validation schema for sign in (only non-empty)
const signInPasswordSchema = z.string().min(1, "Password is required");

// Sign in validation schema
export const signInSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: signInPasswordSchema,
});

// Multi-step signup validation schemas

// Step 1: Account Type Selection
// Step 2: Create Account
export const step2Schema = z
  .object({
    full_name: z
      .string()
      .min(1, "Full name is required")
      .min(2, "Name must be at least 2 characters"),
    email: z.string().email("Please enter a valid email address"),
    password: z.string().superRefine((value, ctx) => {
      const problem = passwordProblem(value);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// Step 3: Contact Information (now optional)
export const step3Schema = z.object({
  phone_number: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
});

// Step 4: Work Background (all optional)
export const step4Schema = z.object({
  job_title: z.string().optional(),
  industry: z.string().optional(),
  years_of_experience: z.string().optional(),
});

