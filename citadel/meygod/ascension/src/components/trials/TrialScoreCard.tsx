"use client";

import { MeyEye, MeyScoreCard } from "@meygod/core";
import { choiceValue, rankPills, skyRankToRank } from "@meygod/core/trials";
import { CHOICE_ELEMENTS, elementMeta } from "@meygod/core/trials";
import {
  entrySkyRank,
  resolvedAbyss,
  type ChoiceElementId,
  type TrialEntry,
} from "@/lib/trials/training-log";
import MeyMandala from "./MeyMandala";
import PillRow from "./PillRow";

const MON = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function fmtDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  if (!y || !m || !d) return key;
  return `${MON[m - 1]} ${d}`;
}

/** The six lights a sealed day logged, each with its pill meter. */
function attrsFor(t: TrialEntry) {
  const rows = CHOICE_ELEMENTS.map((id) => {
    const meta = elementMeta(id);
    const mark = t.marks[id as ChoiceElementId] ?? "refusal";
    return { key: id as string, meta, pills: choiceValue(mark) };
  });
  rows.push({
    key: "sky",
    meta: elementMeta("sky"),
    pills: rankPills(skyRankToRank(entrySkyRank(t))),
  });
  rows.push({
    key: "abyss",
    meta: elementMeta("abyss"),
    pills: choiceValue(resolvedAbyss(t)),
  });
  return rows;
}

/** TrialScoreCard — one sealed day: the mini seal on the left, the six lights
 * as pill meters on the right, the day's note beneath them, the date in the
 * bottom-right corner. */
export default function TrialScoreCard({ trial }: { trial: TrialEntry }) {
  return (
    <MeyScoreCard
      aside={<MeyMandala entry={trial} size={188} mini />}
      footer={fmtDate(trial.date)}
    >
      <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:gap-x-5">
        {attrsFor(trial).map((row) => (
          <div key={row.key} className="flex items-center gap-1.5">
            <MeyEye
              brand={row.meta.brand}
              size={16}
              glow={false}
              motion="auto"
              label={row.meta.attribute}
            />
            <span className="min-w-0 flex-1 truncate font-mono text-[9px] uppercase tracking-wide text-[var(--color-text-muted)]">
              {row.meta.attribute}
            </span>
            <PillRow value={row.pills} brand={row.meta.color} size="sm" />
          </div>
        ))}
      </div>

      {trial.notes.sun && (
        <p className="mt-3 font-[family-name:var(--font-heading)] text-sm leading-snug text-[#1a0b0b]">
          {trial.notes.sun}
        </p>
      )}
    </MeyScoreCard>
  );
}
