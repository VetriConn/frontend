"use client";

import React from "react";
import { useTranslations } from "next-intl";
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineArrowUp,
  HiOutlineArrowDown,
} from "react-icons/hi2";
import {
  SCREENING_QUESTION_TYPES,
  type ScreeningQuestion,
  type ScreeningQuestionType,
  type JobFaq,
} from "@/lib/job-fields";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { inputClasses } from "@/components/ui/formKit";
import { StepHeading } from "./steps/stepKit";

/**
 * Phase-2 builder step: the screening questionnaire, a public FAQ, and the
 * hiring-process stages. Screening answers feed the rank-and-flag score at
 * apply time — nothing here ever auto-rejects a candidate, which is a
 * deliberate choice for this audience.
 *
 * Kept in its own file because the question editor is stateful and sizeable;
 * the wizard shell stays readable by importing just <StepHiring/>.
 */


const WEIGHTS = ["1", "2", "3", "4", "5"] as const;

const YES_NO_OPTIONS = ["yes", "no"] as const;

function newId(): string {
  return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** A small square icon button used across the editors. */
function IconButton({
  onClick,
  label,
  disabled,
  children,
  danger,
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        danger
          ? "border-gray-200 text-gray-600 hover:border-red-300 hover:text-red-600"
          : "border-gray-200 text-gray-600 hover:border-primary hover:text-primary"
      }`}
    >
      {children}
    </button>
  );
}

// ─── Screening questions ─────────────────────────────────────────────────────

function ScreeningQuestionCard({
  question,
  index,
  onChange,
  onRemove,
  onMove,
  isFirst,
  isLast,
}: {
  question: ScreeningQuestion;
  index: number;
  onChange: (next: ScreeningQuestion) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const t = useTranslations("App.postings.hiring");
  const isChoice =
    question.type === "single_choice" || question.type === "multi_choice";
  const canScore = question.type !== "short_text";

  const patch = (partial: Partial<ScreeningQuestion>) =>
    onChange({ ...question, ...partial });

  // Switching type invalidates options / preferred answers, so reset them.
  const changeType = (type: ScreeningQuestionType) => {
    onChange({
      ...question,
      type,
      options: type === "single_choice" || type === "multi_choice" ? question.options ?? [] : undefined,
      preferred_answers: [],
    });
  };

  const setOption = (optIndex: number, value: string) => {
    const options = [...(question.options ?? [])];
    options[optIndex] = value;
    patch({ options });
  };

  const addOption = () => patch({ options: [...(question.options ?? []), ""] });

  const removeOption = (optIndex: number) => {
    const removed = (question.options ?? [])[optIndex];
    patch({
      options: (question.options ?? []).filter((_, i) => i !== optIndex),
      // Drop the removed option from any preferred set that referenced it.
      preferred_answers: (question.preferred_answers ?? []).filter(
        (a) => a !== removed,
      ),
    });
  };

  /**
   * Only yes_no is held to a single preferred answer, and for a reason rather
   * than for tidiness: preferring both "yes" and "no" scores every applicant
   * full marks, which makes the question unrankable and silently disarms its
   * knockout — the scorer only flags when the fraction comes in under 1.
   *
   * single_choice used to be held to one as well, which threw away a
   * distinction the rest of the stack already carries. The scorer marks
   * single-answer types all-or-nothing AGAINST THE SET, so "6-10" plus "10+"
   * is how you say "six years or more" — a preference the schema stores, the
   * score honours and the applicants table ticks, but that this editor was
   * alone in being unable to express.
   */
  const singlePreferred = question.type === "yes_no";

  const togglePreferred = (value: string) => {
    const current = question.preferred_answers ?? [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : singlePreferred
        ? [value]
        : [...current, value];
    patch({ preferred_answers: next });
  };

  const preferred = question.preferred_answers ?? [];
  const choiceOptions = (question.options ?? []).filter((o) => o.trim());
  // The value is what is stored and scored; only yes and no have a
  // translation, the other choices are the employer's own words.
  const preferredCandidates =
    question.type === "yes_no"
      ? YES_NO_OPTIONS.map((value) => ({ value, label: t(`answers.${value}`) }))
      : choiceOptions.map((value) => ({ value, label: value }));

  return (
    <div className="rounded-xl border border-gray-200 p-4 md:p-5">
      <div className="mb-3 flex items-start gap-3">
        <span className="mt-2 text-sm font-semibold text-gray-500">
          {index + 1}
        </span>
        <div className="flex-1">
          <label className="sr-only" htmlFor={`sq-${question.id}`}>
            {t("questionLabel", { number: index + 1 })}
          </label>
          <input
            id={`sq-${question.id}`}
            type="text"
            value={question.question}
            onChange={(e) => patch({ question: e.target.value })}
            placeholder={t("questionPlaceholder")}
            className={inputClasses}
          />
        </div>
        <IconButton
          onClick={() => onMove(-1)}
          label={t("moveQuestionUp")}
          disabled={isFirst}
        >
          <HiOutlineArrowUp className="h-4 w-4" />
        </IconButton>
        <IconButton
          onClick={() => onMove(1)}
          label={t("moveQuestionDown")}
          disabled={isLast}
        >
          <HiOutlineArrowDown className="h-4 w-4" />
        </IconButton>
        <IconButton onClick={onRemove} label={t("removeQuestion")} danger>
          <HiOutlineTrash className="h-5 w-5" />
        </IconButton>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
        <CustomDropdown
          name={`sq-type-${question.id}`}
          label={t("answerType")}
          value={question.type}
          onChange={(v) => changeType(v as ScreeningQuestionType)}
          options={SCREENING_QUESTION_TYPES.map((type) => ({
            value: type,
            label: t(`types.${type}`),
          }))}
          placeholder={t("answerType")}
          hideHeader
        />
        {canScore && (
          <CustomDropdown
            name={`sq-weight-${question.id}`}
            label={t("importance")}
            value={String(question.weight ?? 3)}
            onChange={(v) => patch({ weight: Number(v) })}
            options={WEIGHTS.map((w) => ({
              value: w,
              label: t(`weights.${w}`),
            }))}
            placeholder={t("importance")}
            hideHeader
          />
        )}
      </div>

      {/* Options editor for choice types */}
      {isChoice && (
        <div className="mt-4">
          <p className="mb-1.5 text-sm font-medium text-gray-600">{t("options")}</p>
          <div className="space-y-2">
            {(question.options ?? []).map((opt, optIndex) => (
              <div key={optIndex} className="flex items-center gap-2">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => setOption(optIndex, e.target.value)}
                  placeholder={t("optionLabel", { number: optIndex + 1 })}
                  className={inputClasses}
                  aria-label={t("optionLabel", { number: optIndex + 1 })}
                />
                <IconButton
                  onClick={() => removeOption(optIndex)}
                  label={t("removeOption")}
                  danger
                >
                  <HiOutlineTrash className="h-4 w-4" />
                </IconButton>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addOption}
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-hover"
          >
            <HiOutlinePlus className="h-4 w-4" />
            {t("addOption")}
          </button>
        </div>
      )}

      {/* Preferred answer(s) — the scoring target */}
      {canScore && preferredCandidates.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-sm font-medium text-gray-600">
            {t(singlePreferred ? "preferredOne" : "preferredMany")}{" "}
            <span className="font-normal text-gray-400">
              {t("rankingNote")}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {preferredCandidates.map(({ value, label }) => {
              const on = preferred.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => togglePreferred(value)}
                  className={`min-h-[40px] rounded-full border px-3.5 py-1.5 text-sm font-medium capitalize transition-colors ${
                    on
                      ? "border-primary bg-primary text-white"
                      : "border-gray-300 bg-white text-gray-700 hover:border-primary hover:text-primary"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {/* Both multi-select types are the same row of pills and score
              nothing alike, so the difference is spelled out rather than left
              to be inferred: highlighting three answers on a single-choice
              question widens what you will accept, and on a multi-choice one
              raises what full marks costs. */}
          {!singlePreferred && (
            <p className="mt-2 text-sm text-gray-500">
              {t(
                question.type === "single_choice"
                  ? "singleChoiceNote"
                  : "multiChoiceNote",
              )}
            </p>
          )}
        </div>
      )}

      {question.type === "short_text" && (
        <p className="mt-3 text-sm text-gray-500">
          {t("shortTextNote")}
        </p>
      )}

      {/* Flags */}
      <div className="mt-4 flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={Boolean(question.required)}
            onChange={(e) => patch({ required: e.target.checked })}
            className="h-4 w-4 accent-[var(--color-primary)]"
          />
          {t("required")}
        </label>
        {canScore && preferred.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={Boolean(question.knockout)}
              onChange={(e) => patch({ knockout: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
            {t("knockout")}
          </label>
        )}
      </div>
    </div>
  );
}

// ─── Main step ───────────────────────────────────────────────────────────────

export function StepHiring({
  questions,
  faqs,
  stages,
  setQuestions,
  setFaqs,
  setStages,
}: {
  questions: ScreeningQuestion[];
  faqs: JobFaq[];
  stages: string[];
  setQuestions: (next: ScreeningQuestion[]) => void;
  setFaqs: (next: JobFaq[]) => void;
  setStages: (next: string[]) => void;
}) {
  const t = useTranslations("App.postings.hiring");
  const addQuestion = () =>
    setQuestions([
      ...questions,
      { id: newId(), question: "", type: "yes_no", weight: 3, preferred_answers: [] },
    ]);

  const updateQuestion = (index: number, next: ScreeningQuestion) =>
    setQuestions(questions.map((q, i) => (i === index ? next : q)));

  const removeQuestion = (index: number) =>
    setQuestions(questions.filter((_, i) => i !== index));

  const moveQuestion = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];
    setQuestions(next);
  };

  const addFaq = () => setFaqs([...faqs, { question: "", answer: "" }]);
  const updateFaq = (index: number, next: JobFaq) =>
    setFaqs(faqs.map((f, i) => (i === index ? next : f)));
  const removeFaq = (index: number) =>
    setFaqs(faqs.filter((_, i) => i !== index));

  const addStage = () => setStages([...stages, ""]);
  const updateStage = (index: number, value: string) =>
    setStages(stages.map((s, i) => (i === index ? value : s)));
  const removeStage = (index: number) =>
    setStages(stages.filter((_, i) => i !== index));
  const moveStage = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= stages.length) return;
    const next = [...stages];
    [next[index], next[target]] = [next[target], next[index]];
    setStages(next);
  };

  return (
    <div>
      <StepHeading title={t("heading")}>{t("intro")}</StepHeading>

      {/* Screening questions */}
      <section className="mb-8">
        <h3 className="text-base font-semibold text-gray-900 mb-1">
          {t("questionsHeading")}
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          {t("questionsIntro")}
        </p>
        <div className="space-y-4">
          {questions.map((q, i) => (
            <ScreeningQuestionCard
              key={q.id}
              question={q}
              index={i}
              onChange={(next) => updateQuestion(i, next)}
              onRemove={() => removeQuestion(i)}
              onMove={(dir) => moveQuestion(i, dir)}
              isFirst={i === 0}
              isLast={i === questions.length - 1}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={addQuestion}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-dashed border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:border-primary hover:text-primary transition-colors"
        >
          <HiOutlinePlus className="h-5 w-5" />
          {t("addQuestion")}
        </button>
      </section>

      {/* FAQs */}
      <section className="mb-8">
        <h3 className="text-base font-semibold text-gray-900 mb-1">
          {t("faqHeading")}
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          {t("faqIntro")}
        </p>
        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="rounded-xl border border-gray-200 p-4 md:p-5"
            >
              <div className="mb-2 flex items-start gap-2">
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) =>
                    updateFaq(i, { ...faq, question: e.target.value })
                  }
                  placeholder={t("faqQuestionPlaceholder")}
                  className={inputClasses}
                  aria-label={t("faqQuestionLabel", { number: i + 1 })}
                />
                <IconButton
                  onClick={() => removeFaq(i)}
                  label={t("removeFaq")}
                  danger
                >
                  <HiOutlineTrash className="h-5 w-5" />
                </IconButton>
              </div>
              <textarea
                value={faq.answer}
                onChange={(e) =>
                  updateFaq(i, { ...faq, answer: e.target.value })
                }
                rows={2}
                placeholder={t("faqAnswerPlaceholder")}
                className={`${inputClasses} resize-none`}
                aria-label={t("faqAnswerLabel", { number: i + 1 })}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addFaq}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-dashed border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:border-primary hover:text-primary transition-colors"
        >
          <HiOutlinePlus className="h-5 w-5" />
          {t("addFaq")}
        </button>
      </section>

      {/* Hiring process */}
      <section>
        <h3 className="text-base font-semibold text-gray-900 mb-1">
          {t("processHeading")}
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          {t("processIntro")}
        </p>
        <div className="space-y-2">
          {stages.map((stage, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-sm font-semibold text-primary">
                {i + 1}
              </span>
              <input
                type="text"
                value={stage}
                onChange={(e) => updateStage(i, e.target.value)}
                placeholder={t("stagePlaceholder", { number: i + 1 })}
                className={inputClasses}
                aria-label={t("stageLabel", { number: i + 1 })}
              />
              <IconButton
                onClick={() => moveStage(i, -1)}
                label={t("moveUp")}
                disabled={i === 0}
              >
                <HiOutlineArrowUp className="h-4 w-4" />
              </IconButton>
              <IconButton
                onClick={() => moveStage(i, 1)}
                label={t("moveDown")}
                disabled={i === stages.length - 1}
              >
                <HiOutlineArrowDown className="h-4 w-4" />
              </IconButton>
              <IconButton
                onClick={() => removeStage(i)}
                label={t("removeStage")}
                danger
              >
                <HiOutlineTrash className="h-4 w-4" />
              </IconButton>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addStage}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-dashed border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:border-primary hover:text-primary transition-colors"
        >
          <HiOutlinePlus className="h-5 w-5" />
          {t("addStage")}
        </button>
      </section>
    </div>
  );
}
