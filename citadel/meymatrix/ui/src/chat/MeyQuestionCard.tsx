"use client";

import { useState, type HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyQuestionOption {
  label: string;
  description?: string;
  value?: string;
}

export interface MeyQuestion {
  id?: string;
  header?: string;
  question: string;
  options: MeyQuestionOption[];
  multiple?: boolean;
  /** Allow a free-text custom answer (default true). */
  custom?: boolean;
}

export interface MeyQuestionCardProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  questions: MeyQuestion[];
  onAnswer?: (answers: Record<string, string | string[]>) => void;
  onSkip?: () => void;
  submitLabel?: string;
}

export interface MeyQuestionCardImplProps extends MeyQuestionCardProps {
  element: MeyElement;
}

/**
 * MeyQuestionCard — the agent's blocking question(s) as selectable
 * options with an optional custom text answer. Single-choice by default;
 * `multiple` toggles. Submit hands back label values keyed by question
 * id/header.
 */
export function MeyQuestionCard(props: MeyQuestionCardProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyQuestionCard");
  const Impl = resolveMeyComponent<MeyQuestionCardImplProps>(element, "MeyQuestionCard", MeyQuestionCardImpl);
  return <Impl {...props} element={element} />;
}

function MeyQuestionCardImpl({ element, questions, onAnswer, onSkip, submitLabel = "Submit answers", className, style, ...rest }: MeyQuestionCardImplProps) {
  const theme = useMeyElementTheme(element);
  const [picked, setPicked] = useState<Record<number, string[]>>({});
  const [custom, setCustom] = useState<Record<number, string>>({});

  const choose = (qi: number, value: string) => {
    setPicked((prev) => {
      const cur = prev[qi] ?? [];
      if (questions[qi].multiple) {
        return { ...prev, [qi]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] };
      }
      return { ...prev, [qi]: [value] };
    });
  };

  const answered = questions.every((_, qi) => (picked[qi]?.length ?? 0) > 0 || (custom[qi] ?? "").trim().length > 0);

  const submit = () => {
    const out: Record<string, string | string[]> = {};
    questions.forEach((q, qi) => {
      const keyName = q.id ?? q.header ?? q.question;
      const customText = (custom[qi] ?? "").trim();
      const values = [...(picked[qi] ?? []), ...(customText ? [customText] : [])];
      out[keyName] = q.multiple || values.length > 1 ? values : values[0] ?? "";
    });
    onAnswer?.(out);
  };

  return (
    <div
      {...rest}
      className={["mey-question-card", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      {questions.map((q, qi) => (
        <fieldset key={qi} className="mey-question-card__group">
          {q.header && <legend className="mey-question-card__header">{q.header}</legend>}
          <p className="mey-question-card__question">{q.question}</p>
          <div className="mey-question-card__options">
            {q.options.map((opt) => {
              const value = opt.value ?? opt.label;
              const selected = (picked[qi] ?? []).includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  className={["mey-question-card__option", selected ? "is-selected" : ""].filter(Boolean).join(" ")}
                  onClick={() => choose(qi, value)}
                >
                  <span className="mey-question-card__option-label">{opt.label}</span>
                  {opt.description && <span className="mey-question-card__option-desc">{opt.description}</span>}
                </button>
              );
            })}
          </div>
          {q.custom !== false && (
            <input
              className="mey-question-card__custom"
              placeholder="Custom answer…"
              value={custom[qi] ?? ""}
              onChange={(e) => setCustom((prev) => ({ ...prev, [qi]: e.target.value }))}
              aria-label={`Custom answer for question ${qi + 1}`}
            />
          )}
        </fieldset>
      ))}
      <div className="mey-question-card__actions">
        {onSkip && (
          <button type="button" className="mey-question-card__skip" onClick={onSkip}>Skip</button>
        )}
        <button type="button" className="mey-question-card__submit" disabled={!answered} onClick={submit}>
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
