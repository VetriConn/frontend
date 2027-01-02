"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  HiOutlineBold,
  HiOutlineItalic,
  HiOutlineUnderline,
  HiOutlineListBullet,
  HiOutlineNumberedList,
  HiOutlineLink,
} from "react-icons/hi2";
import { useTranslations } from "next-intl";
import { FIELD_BASE, fieldBorder } from "./fieldStyles";

/**
 * A lightweight rich-text editor for the job Brief — bold, italic, underline,
 * lists and links, no external editor library. It emits HTML; the server keeps
 * only a safe formatting subset (see the jobs-router sanitizer), so what's
 * stored is always safe to render.
 *
 * contentEditable is controlled carefully: the DOM is only re-seeded from the
 * `value` prop when it genuinely differs from what's on screen, so typing never
 * loses the caret.
 */

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  id?: string;
  hasError?: boolean;
  /**
   * Required, because the fallback was a lie. It read `ariaLabel ?? "Job
   * brief"` and the one caller passes exactly "Job brief", so the two arms
   * were the same string and a generic editor was carrying the job board's
   * wording as a default. The next caller gets to name its own field.
   */
  ariaLabel: string;
  /**
   * The id of the element that describes this field: its helper line, or its
   * error. Without it the textbox is announced by name alone, and an error
   * shown under it belongs to nothing as far as a screen reader can tell.
   */
  describedBy?: string;
}

/**
 * `arg` used to live here too, forwarded into `run(cmd, arg)` on every
 * button, and not one of the five entries below ever set it. execCommand's
 * value argument only matters for commands like createLink, which the link
 * button calls directly with a URL it prompts for.
 */
interface ToolButton {
  cmd: string;
  label: "bold" | "italic" | "underline" | "bulleted" | "numbered";
  Icon: React.ComponentType<{ className?: string }>;
}

const BUTTONS: ToolButton[] = [
  { cmd: "bold", label: "bold", Icon: HiOutlineBold },
  { cmd: "italic", label: "italic", Icon: HiOutlineItalic },
  { cmd: "underline", label: "underline", Icon: HiOutlineUnderline },
  { cmd: "insertUnorderedList", label: "bulleted", Icon: HiOutlineListBullet },
  { cmd: "insertOrderedList", label: "numbered", Icon: HiOutlineNumberedList },
];

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder,
  id,
  hasError = false,
  ariaLabel,
  describedBy,
}) => {
  const t = useTranslations("App.profile.editor");
  const ref = useRef<HTMLDivElement>(null);
  const [empty, setEmpty] = useState(!value);

  // Seed / re-seed the DOM only when the incoming value differs from what's
  // already rendered — otherwise every keystroke would reset the caret.
  useEffect(() => {
    const el = ref.current;
    if (el && el.innerHTML !== value) {
      el.innerHTML = value || "";
      setEmpty(!el.textContent?.trim());
    }
  }, [value]);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    setEmpty(!el.textContent?.trim());
    onChange(el.innerHTML);
  };

  const run = (cmd: string, arg?: string) => {
    ref.current?.focus();
    // execCommand is deprecated but still the simplest cross-browser way to do
    // a small formatting toolbar without pulling in an editor framework.
    document.execCommand(cmd, false, arg);
    emit();
  };

  const addLink = () => {
    const url = window.prompt(t("linkPrompt"));
    if (url && /^https?:\/\//i.test(url)) run("createLink", url);
  };

  return (
    <div>
      <div
        role="toolbar"
        aria-label={t("toolbarAria")}
        className="flex flex-wrap items-center gap-1 rounded-t-lg border border-b-0 border-gray-300 bg-gray-50 px-2 py-1.5"
      >
        {BUTTONS.map(({ cmd, label, Icon }) => (
          <button
            key={cmd}
            type="button"
            aria-label={t(label)}
            title={t(label)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(cmd)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-600 transition-colors hover:bg-gray-200 hover:text-gray-900"
          >
            <Icon className="h-5 w-5" />
          </button>
        ))}
        <button
          type="button"
          aria-label={t("addLink")}
          title={t("addLink")}
          onMouseDown={(e) => e.preventDefault()}
          onClick={addLink}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-600 transition-colors hover:bg-gray-200 hover:text-gray-900"
        >
          <HiOutlineLink className="h-5 w-5" />
        </button>
      </div>

      <div className="relative">
        <div
          id={id}
          ref={ref}
          role="textbox"
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          aria-multiline="true"
          aria-label={ariaLabel}
          contentEditable
          suppressContentEditableWarning
          onInput={emit}
          className={`${FIELD_BASE} ${fieldBorder(hasError)} min-h-[9rem] rounded-t-none prose-editor`}
          style={{ whiteSpace: "pre-wrap" }}
        />
        {empty && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-2 text-sm text-gray-400 md:left-4 md:top-3 md:text-base"
          >
            {placeholder ?? t("placeholder")}
          </span>
        )}
      </div>
    </div>
  );
};
