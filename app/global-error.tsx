"use client";

import { LOCALE_COOKIE } from "@/i18n/routing";

// No provider survives a crashed root layout, so the words live here.
const COPY = {
  en: {
    lang: "en-CA",
    title: "Something went wrong",
    body: "The site hit a problem on our side. Trying again usually fixes it.",
    retry: "Try again",
  },
  fr: {
    lang: "fr-CA",
    title: "Un problème est survenu",
    body: "Le site a rencontré un problème de notre côté. Réessayer règle habituellement la situation.",
    retry: "Réessayer",
  },
};

function savedCopy() {
  const french =
    typeof document !== "undefined" &&
    new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=fr(?:;|$)`).test(document.cookie);
  return french ? COPY.fr : COPY.en;
}

/**
 * Last-resort boundary for errors in the root layout itself. Must render its
 * own <html>/<body> because the layout that normally provides them crashed.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  console.error(error);
  const copy = savedCopy();
  return (
    <html lang={copy.lang}>
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          margin: 0,
          background: "#fff",
          color: "#1f2937",
        }}
      >
        <div style={{ maxWidth: "28rem", textAlign: "center", padding: "1rem" }}>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "0.75rem" }}>
            {copy.title}
          </h1>
          <p style={{ lineHeight: 1.6, marginBottom: "2rem", color: "#4b5563" }}>
            {copy.body}
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              padding: "0.75rem 1.5rem",
              minHeight: "48px",
              borderRadius: "9999px",
              background: "#e53e3e",
              color: "#fff",
              fontWeight: 600,
              border: "none",
              cursor: "pointer",
            }}
          >
            {copy.retry}
          </button>
        </div>
      </body>
    </html>
  );
}
