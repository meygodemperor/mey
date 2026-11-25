"use client";

import { MeyEye } from "@meygod/core";
import {
  CHOICES,
  CHOICE_LABEL,
  choiceRank,
  choiceValue,
  rankPills,
  skyRankToRank,
  type Choice,
  type Rank,
} from "@meygod/core/trials";
import {
  entryPowerRank,
  entrySkyRank,
  resolvedAbyss,
  useTrainingLog,
  type ChoiceElementId,
} from "@/lib/trials/training-log";
import type { ElementMeta } from "@meygod/core/trials";
import PillRow from "./PillRow";
import MeyRankBox from "./MeyRankBox";

const inputCls =
  "w-full rounded-lg border-2 border-[#1a0b0b] bg-white px-3 py-2 text-sm text-[#1a0b0b] shadow-[3px_3px_0_#1a0b0b] focus:outline-none focus-visible:outline-3 focus-visible:outline-[#1a0b0b]";

function ChoiceButton({
  choice,
  active,
  brand,
  onClick,
  disabled,
}: {
  choice: Choice;
  active: boolean;
  brand: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={active}
      onClick={onClick}
      className={`choice-btn ${active ? "choice-btn--active" : ""}`}
      style={active ? { background: brand } : undefined}
    >
      {CHOICE_LABEL[choice]}
    </button>
  );
}

/** The stickered sigil with its big letter stamp tucked beneath. */
function MeySigilGrade({ meta, rank }: { meta: ElementMeta; rank: Rank }) {
  return (
    <div className="flex shrink-0 flex-col items-center">
      <span className="block w-16 sm:w-[4.5rem]" style={{ filter: `drop-shadow(0 0 8px ${meta.color}59)` }}>
        <MeyEye brand={meta.brand} fluid glow={false} sticker motion="auto" label={meta.attribute} />
      </span>
      <div className="-mt-[26%]">
        <MeyRankBox rank={rank} size="md" />
      </div>
    </div>
  );
}

/** TrialInput — the body of the score card: the focused direction's mark, its
 * /5 pills, and the hero's own words. Read-only once the direction is cast. */
export default function TrialInput({
  meta,
  editable = true,
}: {
  meta: ElementMeta;
  editable?: boolean;
}) {
  const today = useTrainingLog((s) => s.today);
  const setMark = useTrainingLog((s) => s.setMark);
  const setAbyss = useTrainingLog((s) => s.setAbyss);
  const setNote = useTrainingLog((s) => s.setNote);
  const locked = !editable || today.sealed;

  const isSky = meta.id === "sky";
  const isAbyss = meta.id === "abyss";
  const isSun = meta.id === "sun";

  let rank: Rank;
  let pills: number;
  if (isSun) {
    rank = entryPowerRank(today);
    pills = rankPills(rank);
  } else if (isSky) {
    rank = skyRankToRank(entrySkyRank(today));
    pills = rankPills(rank);
  } else if (isAbyss) {
    rank = choiceRank(resolvedAbyss(today));
    pills = rankPills(rank);
  } else {
    const mark = today.marks[meta.id as ChoiceElementId] ?? "refusal";
    rank = choiceRank(mark);
    pills = choiceValue(mark);
  }

  const noteLabel = isSun
    ? "The day's notes"
    : isSky
      ? "Transcendence log"
      : isAbyss
        ? "What did it teach?"
        : "Your own words";

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
            {meta.label} — {meta.attribute}
          </p>

          <div className="mt-1.5">
            <PillRow value={pills} brand={meta.color} />
          </div>

          {editable ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {isSky || isSun ? (
                <span className="auto-badge">Auto</span>
              ) : isAbyss ? (
                <>
                  {(["pass", "boon"] as const).map((c) => (
                    <ChoiceButton
                      key={c}
                      choice={c}
                      active={today.abyssManual && today.abyss === c}
                      brand={meta.color}
                      disabled={locked}
                      onClick={() => setAbyss(today.abyssManual && today.abyss === c ? null : c)}
                    />
                  ))}
                  {today.abyssManual && (
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => setAbyss(null)}
                      className="choice-btn choice-btn--ghost"
                    >
                      Auto
                    </button>
                  )}
                </>
              ) : (
                CHOICES.map((c) => (
                  <ChoiceButton
                    key={c}
                    choice={c}
                    active={(today.marks[meta.id as ChoiceElementId] ?? null) === c}
                    brand={meta.color}
                    disabled={locked}
                    onClick={() => setMark(meta.id as ChoiceElementId, c)}
                  />
                ))
              )}
            </div>
          ) : (
            <p className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
              {isSky || isSun ? "Auto — rank" : "Rank"} {rank}
            </p>
          )}
        </div>

        <MeySigilGrade meta={meta} rank={rank} />
      </div>

      <div className="mt-3">
        <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
          {noteLabel}
        </span>
        {editable ? (
          <textarea
            rows={3}
            value={today.notes[meta.id]}
            disabled={locked}
            onChange={(e) => setNote(meta.id, e.target.value)}
            placeholder={isSun ? "what did the day ask of you?" : "your own words…"}
            className={inputCls}
          />
        ) : (
          <p className="font-[family-name:var(--font-heading)] text-sm leading-snug text-[#1a0b0b]">
            {today.notes[meta.id] || "—"}
          </p>
        )}
      </div>
    </div>
  );
}
