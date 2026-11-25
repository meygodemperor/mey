"use client";

import { MeyEye, type EyeVariant } from "@/eye";
import { toEyeMotion, useTheme } from "@/lib/store";
import RankBox from "@/components/RankBox";
import { calcPower, formatPower10, powerRank, type TrialInputs } from "@/lib/trials/scores";

interface MockTrial {
  date: string;
  inputs: TrialInputs;
  note: string;
}

const MOCK: MockTrial[] = [
  { date: "Sep 16", inputs: { air: 62, water: 74, earth: 55, fire: 81, sky: 1.1, abyss: 1.0 }, note: "Held the line. Dawn sit + 20 push-ups." },
  { date: "Sep 15", inputs: { air: 40, water: 60, earth: 70, fire: 50, sky: 1.0, abyss: 0.9 }, note: "Heavy day. Short sit, long haul." },
  { date: "Sep 14", inputs: { air: 80, water: 90, earth: 65, fire: 95, sky: 1.4, abyss: 1.1 }, note: "Fire day. Everything lit." },
];

const BARS = [
  { key: "air", label: "Lucidity", variant: "buddy" as EyeVariant, brand: "#22e06a", max: 100 },
  { key: "water", label: "Wisdom", variant: "hero" as EyeVariant, brand: "#0066ff", max: 100 },
  { key: "earth", label: "Fortitude", variant: "foundry" as EyeVariant, brand: "#cc00ff", max: 100 },
  { key: "fire", label: "Overcoming", variant: "cult" as EyeVariant, brand: "#FFE600", max: 100 },
  { key: "sky", label: "Transcendence", variant: "empire" as EyeVariant, brand: "#44ffff", max: 2 },
  { key: "abyss", label: "Rebirth", variant: "vanguard" as EyeVariant, brand: "#ff0066", max: 2 },
] as const;

export default function TrialHistory({ trials = MOCK }: { trials?: MockTrial[] }) {
  const eyeMotion = toEyeMotion(useTheme((s) => s.motion));
  if (trials.length === 0) {
    return (
      <div className="landing-card mx-auto mt-4 max-w-2xl p-6 text-center">
        <p className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase">No trials yet</p>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">Cast your first training — the archive is bare.</p>
      </div>
    );
  }
  return (
    <ol className="mx-auto mt-4 grid max-w-2xl grid-cols-1 gap-3 text-left">
      {trials.map((t) => {
        const power = calcPower(t.inputs);
        const grade = powerRank(power);
        return (
          <li key={t.date} className="landing-card flex items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-text-muted)]">{t.date}</span>
              </div>
              <div className="mt-2 space-y-1">
                {BARS.map((b) => (
                  <div key={b.key} className="flex items-center gap-2">
                    <MeyEye variant={b.variant} size={22} glow={false} motion={eyeMotion} label={b.label} />
                    <span className="w-24 shrink-0 font-mono text-[9px] uppercase tracking-wide text-[var(--color-text-muted)]">
                      {b.label}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#1a0b0b] bg-white">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (t.inputs[b.key] / b.max) * 100)}%`, background: b.brand }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">{t.note}</p>
            </div>
            <div className="flex shrink-0 flex-col items-center">
              <MeyEye variant="god" size={80} float={false} glow={false} motion={eyeMotion} label="Power" />
              <RankBox rank={grade} value={formatPower10(power)} className="mt-2" />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
