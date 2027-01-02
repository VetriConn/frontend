/**
 * Shared API client utilities
 * Base URL, request helpers, and common utilities
 */

import type { Locale } from "@/i18n/routing";
import { API_CONFIG } from "../api-config";
import type { Attachment, BackendAttachment } from "@/types/api";
import { analyticsAllowed } from "@/lib/consent";

export const API_BASE_URL = API_CONFIG.BASE_URL;

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedApiEnvelope<T> extends ApiEnvelope<T> {
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

type ApiFetchInit = RequestInit & {
  skipContentTypeHeaderCheck?: boolean;
};

/**
 * One field the server refused, as its validation layer reports it. `field`
 * is the request's own name for it ("salary_min", or a dotted path into a
 * list), which is not always the name the form on screen uses.
 */
export interface ApiFieldError {
  field: string;
  message: string;
}

/**
 * A request the server answered, and refused.
 *
 * `message` is the server's own sentence, exactly as before, so every existing
 * `catch` and every `rejects.toThrow("...")` reads the same thing; `status` is
 * the part that used to be thrown away. Callers that need to tell one refusal
 * from another had nothing to go on but the prose, which is a contract no
 * backend author knows they are holding: the events editor has to tell a 409
 * from a 500 to say "somebody else changed this" instead of "that failed".
 *
 * Only raised for a response. A network failure is a NetworkError, because
 * there is no status to carry.
 */
export class ApiError extends Error {
  readonly status: number;
  /**
   * The fields the server refused, each with its own sentence. Empty unless
   * the refusal was a validation failure.
   *
   * The API answers a bad body with the message "Validation failed" and the
   * reasons in `errors`. Only the message used to survive, so a form could
   * tell its user that something was wrong and never what: the one sentence
   * that named the field was thrown away here.
   */
  readonly fieldErrors: readonly ApiFieldError[];

  constructor(
    status: number,
    message: string,
    fieldErrors: readonly ApiFieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** Whether a thrown value is the server refusing with a given status. */
export function isApiStatus(error: unknown, status: number): boolean {
  return error instanceof ApiError && error.status === status;
}

/**
 * Said here and not in the catalogue because this is thrown outside React,
 * and most screens show a caught error's message as it is.
 */
const UNREACHABLE: Record<Locale, string> = {
  en: "We couldn't reach the server. Check your connection and try again.",
  fr: "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
};

const pageLocale = (): Locale =>
  typeof document !== "undefined" &&
  document.documentElement.lang.startsWith("fr")
    ? "fr"
    : "en";

/**
 * The request never reached an answer. Not an ApiError, which callers read as
 * a refusal.
 */
export class NetworkError extends Error {
  constructor() {
    super(UNREACHABLE[pageLocale()]);
    this.name = "NetworkError";
  }
}

/**
 * The sentence to show for a thrown value, or the caller's fallback.
 */
export function errorSentence(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

// Once a dead session is detected we send the user to sign in exactly once —
// concurrent failing requests must not stack up redirects.
let redirectingToSignin = false;

/**
 * Endpoints where a 401/403 is an expected answer to a fresh attempt (wrong
 * password, bad/expired token in an email link) rather than an expired session,
 * so they must NOT trigger the auto sign-out.
 */
function isPreAuthEndpoint(url: string): boolean {
  return (
    /\/api\/v1\/auth\/(login|register|two-factor|forgot-password|reset-password|verify-email|resend-verification|check-verification|check-email)/i.test(
      url,
    ) || /\/invites\/accept/i.test(url)
  );
}

/**
 * A previously-valid session has expired or been revoked. Rather than leaving
 * the page stuck on error/loading states, send the user to sign in and bring
 * them back to where they were afterward.
 */
function handleExpiredSession(): void {
  if (typeof window === "undefined" || redirectingToSignin) return;
  const path = window.location.pathname;
  if (path.startsWith("/signin")) return;
  // Only bounce out of the authenticated areas. A 401 while browsing public
  // pages (an anonymous visitor) is normal and must not force a sign-in.
  if (!path.startsWith("/dashboard") && !path.startsWith("/admin")) return;
  redirectingToSignin = true;
  // `redirect` is the return-url param the sign-in page reads (RETURN_URL_PARAM).
  const back = path + window.location.search;
  window.location.assign(
    `/signin?reason=session-expired&redirect=${encodeURIComponent(back)}`,
  );
}

function getErrorMessageFromPayload(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;

  const maybeMessage = (payload as { message?: unknown }).message;
  if (typeof maybeMessage === "string" && maybeMessage.trim()) {
    return maybeMessage;
  }

  const maybeError = (payload as { error?: unknown }).error;
  if (typeof maybeError === "string" && maybeError.trim()) {
    return maybeError;
  }

  return null;
}

/**
 * The per-field reasons in a refusal, or none. Read defensively: this is a
 * response body, and an entry that is not a field and a sentence is dropped
 * rather than trusted.
 */
function getFieldErrorsFromPayload(payload: unknown): ApiFieldError[] {
  if (!payload || typeof payload !== "object") return [];

  const maybeErrors = (payload as { errors?: unknown }).errors;
  if (!Array.isArray(maybeErrors)) return [];

  return maybeErrors.flatMap((entry: unknown): ApiFieldError[] => {
    if (!entry || typeof entry !== "object") return [];
    const { field, message } = entry as { field?: unknown; message?: unknown };
    return typeof field === "string" &&
      typeof message === "string" &&
      message.trim()
      ? [{ field, message }]
      : [];
  });
}

export async function apiFetch<T>(
  url: string,
  init: ApiFetchInit = {},
): Promise<T> {
  try {
    // Custom header the backend requires on cookie-authenticated mutations
    // (CSRF defense — a cross-site form/simple request cannot set it).
    const headers = new Headers(init.headers);
    if (!headers.has("X-Requested-With")) {
      headers.set("X-Requested-With", "XMLHttpRequest");
    }
    /*
     * Carry the visitor's cookie-notice answer on every call, so the
     * backend's traffic middleware can honour it.
     *
     * Without this the notice was only half true: declining stopped the
     * landing beacon, but the server still recorded every API call the
     * visitor made, with a daily visitor hash, while the preferences panel
     * showed analytics switched off.
     *
     * Sent on every request rather than only on a refusal, so that a
     * MISSING header keeps meaning "no visitor behind this call" for server
     * renders and monitoring probes. Server side there is no window,
     * analyticsAllowed() is false, and "denied" is the honest answer there
     * too: an ISR fetch is our own machine, not somebody browsing.
     */
    if (!headers.has("X-Analytics-Consent")) {
      headers.set(
        "X-Analytics-Consent",
        analyticsAllowed() ? "granted" : "denied",
      );
    }
    const response = await fetch(url, {
      credentials: "include",
      ...init,
      headers,
    });

    const contentType = response.headers.get("content-type") || "";
    const shouldTreatAsJson =
      init.skipContentTypeHeaderCheck ||
      contentType.includes("application/json");

    let payload: unknown = null;
    if (response.status !== 204) {
      if (shouldTreatAsJson) {
        payload = await response.json();
      } else {
        const textPayload = await response.text();
        // Something between us and the API answered, a proxy's error page for
        // one. Its text is for the log and not for the reader.
        console.error(
          `Server returned non-JSON response: ${response.status} ${response.statusText}. Response: ${textPayload}`,
        );
        throw new NetworkError();
      }
    }

    if (!response.ok) {
      const message =
        getErrorMessageFromPayload(payload) ||
        `HTTP ${response.status}: ${response.statusText}`;

      // A dead session (401, or the "invalid/expired token" 403) on any
      // authenticated request → sign the user out cleanly instead of leaving
      // the UI wedged. Login/verify flows are excluded so their own errors show.
      const sessionExpired =
        response.status === 401 ||
        (response.status === 403 && /invalid or expired token/i.test(message));
      if (sessionExpired && !isPreAuthEndpoint(url)) {
        handleExpiredSession();
      }

      throw new ApiError(
        response.status,
        message,
        getFieldErrorsFromPayload(payload),
      );
    }

    return payload as T;
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new NetworkError();
    }

    throw error;
  }
}


// ============================================================================
// Attachment Normalization
// ============================================================================

export function normalizeAttachment(
  backendAttachment: BackendAttachment,
): Attachment {
  return {
    // Backend fields
    _id: backendAttachment._id,
    name: backendAttachment.name,
    url: backendAttachment.url,
    file_type: backendAttachment.file_type,
    file_size: backendAttachment.file_size,
    upload_date: backendAttachment.upload_date,
    description: backendAttachment.description,

    // Frontend compatibility fields
    id: backendAttachment._id || backendAttachment.id,
    type: backendAttachment.file_type || backendAttachment.type,
    size: backendAttachment.file_size || backendAttachment.size,
    uploadedAt: backendAttachment.upload_date || backendAttachment.uploadedAt,
    preview: backendAttachment.preview,
  };
}

export function normalizeAttachments(
  attachments: BackendAttachment[],
): Attachment[] {
  if (!Array.isArray(attachments)) return [];
  return attachments.map(normalizeAttachment);
}
