"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  HiOutlinePencilSquare,
  HiOutlinePlusCircle,
  HiOutlineXMark,
} from "react-icons/hi2";
import { HiOutlineRectangleGroup } from "react-icons/hi2";
import { useTranslations } from "next-intl";
import { searchSkills, storedSkillFor, ALL_SKILLS } from "@/lib/skills-data";
import { useSkillLabel } from "@/hooks/useSkillLabel";
import { useAnchoredMenu } from "@/hooks/useAnchoredMenu";
import { FIELD_LABEL } from "./fieldStyles";
import { PANEL_SURFACE } from "./panelStyles";

// ─── Types ──────────────────────────────────────────────────────────────────────

interface SkillsCardProps {
  skills: string[];
  onEdit: () => void;
}

interface SkillsEditProps {
  skills: string[];
  onSkillsChange: (skills: string[]) => void;
}

// ─── Skill Tag ──────────────────────────────────────────────────────────────────

function SkillTag({
  skill,
  onRemove,
}: {
  skill: string;
  onRemove?: () => void;
}) {
  const t = useTranslations("App.profile.skills");
  const labelOf = useSkillLabel();

  return (
    <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-700 border border-red-200 rounded-full px-3 py-1 text-sm font-medium">
      {labelOf(skill)}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] p-2 -m-1 rounded-full hover:bg-red-200 transition-colors cursor-pointer"
          aria-label={t("remove", { skill: labelOf(skill) })}
        >
          <HiOutlineXMark className="w-4 h-4 md:w-5 md:h-5" />
        </button>
      )}
    </span>
  );
}

// ─── Skills Display (Read-only) ─────────────────────────────────────────────────

export const SkillsCard: React.FC<SkillsCardProps> = ({ skills, onEdit }) => {
  const t = useTranslations("App.profile.skills");
  const tCommon = useTranslations("App.profile.common");

  return (
    <div className={`${PANEL_SURFACE} p-4 md:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <HiOutlineRectangleGroup className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
          <h3 className="text-lg md:text-xl font-bold text-gray-900">{t("title")}</h3>
        </div>
        <button
          onClick={onEdit}
          className="flex items-center gap-1.5 px-4 py-2 md:px-5 md:py-2.5 min-h-[44px] bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium text-sm md:text-base"
          aria-label={skills.length > 0 ? t("edit") : t("addAria")}
        >
          <HiOutlinePencilSquare className="w-4 h-4 md:w-5 md:h-5" />
          {skills.length > 0 ? tCommon("edit") : t("add")}
        </button>
      </div>

      {skills.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <SkillTag key={skill} skill={skill} />
          ))}
        </div>
      ) : (
        <div className="text-center py-6">
          <HiOutlineRectangleGroup className="w-8 h-8 md:w-12 md:h-12 text-gray-300 mx-auto mb-2" />
          <p className="text-sm text-gray-500 mb-1">{t("empty")}</p>
          <p className="text-gray-400 text-xs">
            {t("emptyHint")}
          </p>
        </div>
      )}
    </div>
  );
};

// ─── Skills Edit Form (for EditDialog) ──────────────────────────────────────────

export const SkillsEditForm: React.FC<SkillsEditProps> = ({
  skills,
  onSkillsChange,
}) => {
  const t = useTranslations("App.profile.skills");
  const labelOf = useSkillLabel();
  const [inputValue, setInputValue] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLUListElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  /**
   * The suggestion list is `fixed`, not `absolute`.
   *
   * Same bug as the other five: an absolutely positioned menu is clipped by
   * any ancestor with overflow set, and profile cards have it. A fixed
   * element is positioned against the viewport and ancestor overflow cannot
   * reach it. See hooks/useAnchoredMenu.
   */
  const { coords } = useAnchoredMenu(showSuggestions, containerRef);

  // Max skills allowed
  const MAX_SKILLS = 25;
  const isAtMax = skills.length >= MAX_SKILLS;

  // Update suggestions when input changes
  useEffect(() => {
    if (inputValue.trim()) {
      const results = searchSkills(inputValue, skills, 8, labelOf);
      setSuggestions(results);
      setShowSuggestions(results.length > 0);
      setHighlightedIndex(-1);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [inputValue, skills, labelOf]);

  // Close suggestions on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Scroll highlighted suggestion into view
  useEffect(() => {
    if (highlightedIndex >= 0 && suggestionsRef.current) {
      const items = suggestionsRef.current.querySelectorAll("li");
      items[highlightedIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex]);

  const addSkill = useCallback(
    (skill: string) => {
      const typed = skill.trim();
      if (!typed) return;
      const trimmed = storedSkillFor(typed, labelOf);
      if (skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) return;
      if (isAtMax) return;

      onSkillsChange([...skills, trimmed]);
      setInputValue("");
      setShowSuggestions(false);
      setHighlightedIndex(-1);
      inputRef.current?.focus();
    },
    [skills, onSkillsChange, isAtMax, labelOf],
  );

  const removeSkill = useCallback(
    (skillToRemove: string) => {
      onSkillsChange(skills.filter((s) => s !== skillToRemove));
      inputRef.current?.focus();
    },
    [skills, onSkillsChange],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : prev,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
        addSkill(suggestions[highlightedIndex]);
      } else if (inputValue.trim()) {
        addSkill(inputValue);
      }
    } else if (e.key === "Backspace" && !inputValue && skills.length > 0) {
      removeSkill(skills[skills.length - 1]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setHighlightedIndex(-1);
    }
  };

  // Show popular suggestions when input is focused but empty
  const handleFocus = () => {
    if (!inputValue.trim() && skills.length === 0) {
      // Show a curated starter set
      const starters = ALL_SKILLS.slice(0, 8).filter(
        (s) => !skills.includes(s),
      );
      setSuggestions(starters);
      setShowSuggestions(starters.length > 0);
    } else if (inputValue.trim()) {
      setShowSuggestions(suggestions.length > 0);
    }
  };

  return (
    <div className="space-y-4">
      {/* Current skills */}
      {skills.length > 0 && (
        <div>
          <label className={FIELD_LABEL}>
            {t("yours", { count: skills.length, max: MAX_SKILLS })}
          </label>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <SkillTag
                key={skill}
                skill={skill}
                onRemove={() => removeSkill(skill)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Input with autocomplete */}
      <div ref={containerRef} className="relative">
        <label className={FIELD_LABEL}>
          {skills.length > 0 ? t("addMore") : t("add")}
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            disabled={isAtMax}
            /* No focus overrides here. The form-input utility in globals.css
               already sets a non-red focus, for the reason its own comment
               gives, and these three classes were quietly putting the red
               ring back on top of it. */
            className="form-input pr-10 px-3 py-2 md:px-4 md:py-3 text-sm md:text-base"
            placeholder={
              isAtMax
                ? t("max", { max: MAX_SKILLS })
                : t("searchPlaceholder")
            }
            role="combobox"
            aria-expanded={showSuggestions}
            aria-controls="skills-suggestions"
            aria-activedescendant={
              highlightedIndex >= 0
                ? `skill-option-${highlightedIndex}`
                : undefined
            }
            autoComplete="off"
          />
          {inputValue && !isAtMax && (
            <button
              type="button"
              onClick={() => addSkill(inputValue)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-primary hover:text-primary-hover cursor-pointer"
              aria-label={t("addOne")}
              title={t("addOne")}
            >
              <HiOutlinePlusCircle className="w-5 h-5 md:w-6 md:h-6" />
            </button>
          )}
        </div>

        {/* Autocomplete dropdown */}
        {showSuggestions && (
          <ul
            id="skills-suggestions"
            ref={suggestionsRef}
            role="listbox"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.width,
              zIndex: 9999,
            }}
            className="bg-white border border-gray-200 rounded-lg shadow-lg max-h-[200px] overflow-y-auto py-1"
          >
            {suggestions.map((suggestion, idx) => (
              <li
                key={suggestion}
                id={`skill-option-${idx}`}
                role="option"
                aria-selected={highlightedIndex === idx}
                className={`px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                  highlightedIndex === idx
                    ? "bg-red-50 text-red-700"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
                onClick={() => addSkill(suggestion)}
                onMouseEnter={() => setHighlightedIndex(idx)}
              >
                {labelOf(suggestion)}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Help text */}
      <p className="text-xs text-gray-400">
        {t("help")}
      </p>
    </div>
  );
};
