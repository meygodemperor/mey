"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MeyButton, MeyCard, MeyInput, MeyLabel } from "@meymatrix/ui";
import type { ExerciseClient } from "@/lib/offline";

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
 * The interactive slider widget: a fraction bar (or number line) the
 * learner drags. The submitted answer is the fraction/position itself —
 * computed from where the thumb lands, never picked from a list.
 */
function SliderWidget({
  exercise,
  value,
  onChange,
  disabled,
}: {
  exercise: ExerciseClient;
  value: number;
  onChange: (v: number) => void;
  disabled: boolean;
}) {
  const data = exercise.prompt_data as { mode?: string; den?: number; min?: number; max?: number; step?: number };
  const min = Number(data.min ?? 0);
  const max = Number(data.max ?? 1);
  const isBar = data.mode !== "number-line";
  const den = isBar ? Math.max(1, Number(data.den ?? 4)) : 0;
  const pct = ((value - min) / (max - min)) * 100;
  const display = isBar ? `${Math.round(value * den)}/${den}` : value.toFixed(2);

  return (
    <div className="flex flex-col gap-3" data-testid="slider-widget">
      {isBar && (
        <div
          className="relative h-10 w-full overflow-hidden rounded-lg border"
          style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface-muted)" }}
          aria-hidden="true"
        >
          <div className="flex h-full">
            {Array.from({ length: den }, (_, i) => (
              <div
                key={i}
                className="flex-1 border-r last:border-r-0"
                style={{
                  borderColor: "var(--mey-line)",
                  background:
                    (Math.round(value * den) - 1) >= i
                      ? "color-mix(in srgb, var(--mey-accent) 55%, transparent)"
                      : "transparent",
                }}
              />
            ))}
          </div>
          <div
            className="absolute top-0 h-full w-1.5"
            style={{ left: `calc(${pct}% - 3px)`, background: "var(--mey-accent)" }}
          />
        </div>
      )}
      <input
        type="range"
        aria-label={isBar ? "Fraction bar position" : "Number line position"}
        min={min}
        max={max}
        step={isBar ? 1 / den : Number(data.step ?? 0.05)}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--mey-accent)]"
      />
      <p className="font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
        position <span className="text-base font-bold" style={{ color: "var(--mey-text)" }}>{display}</span>
        {!isBar && <span> on {min}…{max}</span>}
      </p>
    </div>
  );
}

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
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [sliderValue, setSliderValue] = useState<number>(() => {
    const d = exercise.prompt_data as { min?: number };
    return Number(d.min ?? 0);
  });
  const [hints, setHints] = useState(0);
  const [hintShown, setHintShown] = useState(false);

  const choices = (exercise.prompt_data.choices as string[] | undefined) ?? [];
  const leftItems = (exercise.prompt_data.left as string[] | undefined) ?? [];
  const rightOptions = useMemo(() => {
    // Client-safe option set (prompt_data.right); display order shuffled
    // deterministically so the answer is never simply "same row".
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
        return leftItems.every((l) => pairs[l]) ? { pairs } : null;
      case "slider":
        return { value: sliderValue };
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
            {choices.map((c, i) => (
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
            <MeyLabel htmlFor={`num-${exercise.id}`}>Your answer</MeyLabel>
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
                  value={pairs[l] ?? ""}
                  onChange={(e) => setPairs((p) => ({ ...p, [l]: e.target.value }))}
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

        {exercise.kind === "slider" && (
          <SliderWidget exercise={exercise} value={sliderValue} onChange={setSliderValue} disabled={!!disabled} />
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
