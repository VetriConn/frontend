"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

// ─── Types ──────────────────────────────────────────────────────────────────────

export type TextSize = "normal" | "large" | "extra-large";

interface AccessibilityState {
  textSize: TextSize;
  highContrast: boolean;
}

interface AccessibilityContextValue extends AccessibilityState {
  setTextSize: (size: TextSize) => void;
  setHighContrast: (enabled: boolean) => void;
}

const STORAGE_KEY = "vetriconn-accessibility";

const defaults: AccessibilityState = {
  textSize: "normal",
  highContrast: false,
};

// ─── Font-size mapping ──────────────────────────────────────────────────────────

const TEXT_SIZE_MAP: Record<TextSize, string> = {
  normal: "100%",
  large: "112%",
  "extra-large": "125%",
};

// ─── Context ────────────────────────────────────────────────────────────────────

const AccessibilityContext = createContext<AccessibilityContextValue | null>(
  null,
);

// ─── Provider ───────────────────────────────────────────────────────────────────

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AccessibilityState>(defaults);
  const [mounted, setMounted] = useState(false);

  // These preferences apply to every page, with no route gate.
  //
  // There used to be one, and it kept shrinking: first "dashboard only", then
  // dashboard plus /jobs. Each widening was prompted by finding another page
  // where someone who had asked for larger text was silently given small
  // text — most recently /faq and /about, which are the longest continuous
  // reading on the site, and the signed-out auth pages, where the person who
  // most needs the setting has just been handed a form to fill in.
  //
  // The gate was never protecting a real constraint. A preference the user
  // set explicitly is theirs to have honoured, and a layout that cannot take
  // 125% is a layout bug rather than a reason to ignore them.

  // Load persisted preferences on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AccessibilityState>;
        setState((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore parse errors
    }
    setMounted(true);
  }, []);

  // Persist whenever state changes (after mount)
  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, mounted]);

  // Apply text-size to <html>: the font size itself, and its name in
  // data-text-size for the styles that have to know which size is in force
  // (a stylesheet cannot read a font size). The pre-paint script in
  // components/layout/RootShell.tsx sets the same two things from the same
  // saved value, so a page is right before this has run.
  useEffect(() => {
    if (!mounted) return;
    const html = document.documentElement;
    if (state.textSize !== "normal") {
      html.style.fontSize = TEXT_SIZE_MAP[state.textSize];
      html.dataset.textSize = state.textSize;
    } else {
      html.style.removeProperty("font-size");
      delete html.dataset.textSize;
    }
  }, [state.textSize, mounted]);

  // Apply high-contrast class to <html>.
  useEffect(() => {
    if (!mounted) return;
    const html = document.documentElement;
    if (state.highContrast) {
      html.classList.add("high-contrast");
    } else {
      html.classList.remove("high-contrast");
    }
  }, [state.highContrast, mounted]);

  const setTextSize = useCallback((size: TextSize) => {
    setState((prev) => ({ ...prev, textSize: size }));
  }, []);

  const setHighContrast = useCallback((enabled: boolean) => {
    setState((prev) => ({ ...prev, highContrast: enabled }));
  }, []);

  return (
    <AccessibilityContext.Provider
      value={{
        textSize: state.textSize,
        highContrast: state.highContrast,
        setTextSize,
        setHighContrast,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

// ─── Hook ───────────────────────────────────────────────────────────────────────

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error(
      "useAccessibility must be used within an <AccessibilityProvider>",
    );
  }
  return ctx;
}
