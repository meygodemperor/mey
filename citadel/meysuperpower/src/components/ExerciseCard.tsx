"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MeyButton, MeyCard, MeyInput, MeyLabel } from "@meymatrix/ui";
import type { ExerciseClient } from "@/lib/board-types";

export interface SubmittedAttempt {
  answer: Record<string, unknown>;
  hints_used: number;
  time_ms: number;
}

function shuffled<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    return ((h >>> 0) % 100000) / 100000;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * One exercise, graded server-side: the card collects an answer and
 * hands it to the lesson runner, which posts it to /api/attempts.
 * `answer_data` is never in this component's props.
 */
export default function ExerciseCard({
  exercise,
  disabled,
  onSubmit,
}: {
  exercise: ExerciseClient;
  disabled?: boolean;
  onSubmit: (attempt: SubmittedAttempt) => void;
}) {
  const startedAt = useRef(Date.now());
  useEffect(() => {
    startedAt.current = Date.now();
  }, [exercise.id]);

  const [choice, setChoice] = useState<number | null>(null);
  const [numeric, setNumeric] = useState("");
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [hints, setHints] = useState(0);
  const [hintShown, setHintShown] = useState(false);

  const options = (exercise.prompt_data.options as string[] | undefined) ?? [];
  const unit = exercise.prompt_data.unit as string | undefined;
  const leftItems = (exercise.prompt_data.left as string[] | undefined) ?? [];
  const rightOptions = useMemo(() => {
    const rights = (exercise.prompt_data.right as string[] | undefined) ?? [];
    return shuffled(rights, exercise.id);
  }, [exercise.id, exercise.prompt_data.right]);

  function buildAnswer(): Record<string, unknown> | null {
    switch (exercise.kind) {
      case "mcq":
        return choice === null ? null : { choice };
      case "numeric": {
        const v = Number(numeric);
        return numeric.trim() === "" || Number.isNaN(v) ? null : { value: v };
      }
      case "matching":
        return leftItems.every((l) => mapping[l]) ? { mapping } : null;
    }
  }

  const answer = buildAnswer();

  return (
    <MeyCard>
      <div className="flex flex-col gap-4">
        <p className="text-base leading-relaxed" style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.12rem" }}>
          {exercise.prompt}
        </p>

        {exercise.kind === "mcq" && (
          <div className="grid gap-2" role="radiogroup" aria-label="Choices">
            {options.map((c, i) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={choice === i}
                disabled={disabled}
                onClick={() => setChoice(i)}
                className="rounded-lg border px-4 py-3 text-left font-mono text-base transition"
                style={{
                  borderColor: choice === i ? "var(--mey-accent)" : "var(--mey-line-strong)",
                  background: choice === i ? "color-mix(in srgb, var(--mey-accent) 18%, var(--mey-surface))" : "var(--mey-surface)",
                  color: "var(--mey-text)",
                }}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {exercise.kind === "numeric" && (
          <div className="flex max-w-xs flex-col gap-1.5">
            <MeyLabel htmlFor={`num-${exercise.id}`}>Your answer{unit ? ` (${unit})` : ""}</MeyLabel>
            <MeyInput
              id={`num-${exercise.id}`}
              type="number"
              inputMode="decimal"
              step="any"
              disabled={disabled}
              value={numeric}
              onChange={(e) => setNumeric(e.target.value)}
              placeholder="0.00"
            />
          </div>
        )}

        {exercise.kind === "matching" && (
          <div className="flex flex-col gap-2">
            {leftItems.map((l) => (
              <div key={l} className="flex flex-wrap items-center gap-2">
                <span className="min-w-16 font-mono text-base font-bold">{l}</span>
                <span aria-hidden="true">→</span>
                <select
                  aria-label={`Match for ${l}`}
                  disabled={disabled}
                  value={mapping[l] ?? ""}
                  onChange={(e) => setMapping((p) => ({ ...p, [l]: e.target.value }))}
                  className="rounded-md border px-2 py-2 font-mono text-base"
                  style={{
                    borderColor: "var(--mey-line-strong)",
                    background: "var(--mey-surface)",
                    color: "var(--mey-text)",
                  }}
                >
                  <option value="">choose…</option>
                  {rightOptions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {hintShown && (
          <p className="rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)" }}>
            <strong>Hint:</strong> {exercise.hint}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <MeyButton
            type="button"
            disabled={disabled || !answer}
            onClick={() =>
              answer &&
              onSubmit({ answer, hints_used: hints, time_ms: Date.now() - startedAt.current })
            }
          >
            Check answer
          </MeyButton>
          <MeyButton
            type="button"
            variant="ghost"
            disabled={disabled || hintShown}
            onClick={() => {
              setHintShown(true);
              setHints((h) => h + 1);
            }}
          >
            Hint{hintShown ? "" : ` (${hints} used)`}
          </MeyButton>
        </div>
      </div>
    </MeyCard>
  );
}
