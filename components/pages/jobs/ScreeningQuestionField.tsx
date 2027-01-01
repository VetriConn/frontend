"use client";

import { useTranslations } from "next-intl";
import type { ScreeningQuestion } from "@/lib/job-fields";
import { FIELD_LABEL } from "@/components/ui/fieldStyles";
import { RequiredMark } from "@/components/ui/RequiredMark";

/** A `t` scoped to `JobApplyForm`, as far as an answer needs one. */
export type ScreeningAnswerTranslator = (
  key: "screeningYes" | "screeningNo",
) => string;

/**
 * An answer as the applicant reads it, on its chip and in the review pane.
 *
 * Only the two answers to a yes or no question are ours to name: they are
 * stored as the codes "yes" and "no", which is what the employer's side
 * reads, and the word comes from the catalogue. Every other answer is an
 * option the employer wrote, or what the applicant typed, and is printed as
 * it is.
 */
export function screeningAnswerLabel(
  t: ScreeningAnswerTranslator,
  question: Pick<ScreeningQuestion, "type">,
  answer: string,
): string {
  if (question.type !== "yes_no") return answer;
  if (answer === "yes") return t("screeningYes");
  if (answer === "no") return t("screeningNo");
  return answer;
}

/**
 * One employer screening question, and the control that answers it.
 *
 * Lifted out of JobApplicationForm so the thing that was wrong with it can be
 * tested. What was wrong: the question sat in a `<label>` with no `htmlFor`
 * that wrapped no control, which is a label naming nothing. The textarea it
 * was supposed to name therefore had no accessible name at all — announced as
 * an empty edit field — and the choice questions were a bare run of buttons
 * with no indication of which question they answered or how many to pick.
 *
 * The choice options are real radios and checkboxes, visually hidden behind
 * the chip styling. Buttons carrying role="radio" would have looked the same
 * and read the same, but a radiogroup owes the user arrow-key movement
 * between options, and only a real input gives that without hand-written key
 * handling to get wrong.
 */
export function ScreeningQuestionField({
  question,
  value,
  onChange,
}: {
  question: ScreeningQuestion;
  /** Selected options, or a single-element array holding the typed answer. */
  value: string[];
  onChange: (values: string[]) => void;
}) {
  // The question is the employer's own words. The three things around it
  // are ours: the word for the asterisk, the placeholder, and yes and no.
  const t = useTranslations("JobApplyForm");
  const labelId = `screening-${question.id}-label`;
  const fieldId = `screening-${question.id}`;

  // "*" is a visual convention: a screen reader either skips it as
  // punctuation or reads "star" mid-question. The word goes to assistive
  // tech, the asterisk stays visual. RequiredMark draws both, and is handed
  // the word in the reader's language.
  const label = (
    <>
      {question.question}
      {question.required && (
        <RequiredMark className="ml-0.5" label={t("requiredMark")} />
      )}
    </>
  );

  if (question.type === "short_text") {
    return (
      <div>
        <label
          id={labelId}
          htmlFor={fieldId}
          className={FIELD_LABEL}
        >
          {label}
        </label>
        <textarea
          id={fieldId}
          value={value[0] ?? ""}
          onChange={(e) => onChange(e.target.value ? [e.target.value] : [])}
          rows={3}
          aria-required={question.required || undefined}
          className="form-input resize-none"
          placeholder={t("screeningAnswerPlaceholder")}
        />
      </div>
    );
  }

  const multi = question.type === "multi_choice";
  const options =
    question.type === "yes_no" ? ["yes", "no"] : question.options ?? [];

  return (
    // fieldset/legend is what names a group of controls. min-w-0 because a
    // fieldset defaults to min-width: min-content and would otherwise refuse
    // to shrink inside the form's flex column.
    <fieldset className="min-w-0">
      <legend
        id={labelId}
        className={FIELD_LABEL}
      >
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const on = value.includes(opt);
          return (
            <label
              key={opt}
              className={`min-h-[44px] inline-flex items-center rounded-lg border px-4 py-2 text-sm font-medium transition-colors cursor-pointer border-gray-300 bg-white text-gray-700 hover:border-primary hover:text-primary has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
                question.type === "yes_no" ? "capitalize" : ""
              }`}
            >
              <input
                type={multi ? "checkbox" : "radio"}
                name={fieldId}
                value={opt}
                checked={on}
                aria-required={question.required || undefined}
                onChange={() =>
                  onChange(
                    multi
                      ? on
                        ? value.filter((v) => v !== opt)
                        : [...value, opt]
                      : [opt],
                  )
                }
                className="sr-only"
              />
              {screeningAnswerLabel(t, question, opt)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
