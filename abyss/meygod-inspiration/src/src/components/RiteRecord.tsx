"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MeyEye, type EyeVariant } from "@/eye";
import { TagBox } from "@/components/comic";
import { toEyeMotion, useTheme } from "@/lib/store";
import { useTrainingLog, type TrainingCast } from "@/lib/trials/log";
import { computeStreak, riteCasts, totalSeatedMinutes } from "@/lib/trials/log-stats";
import { SLOT_SLUGS, type MandalaSlotId } from "@/lib/trials/mandala-geometry";
import type { TrainingType } from "@/components/HeroTrainingDialog";

export interface RiteDef {
  slot: MandalaSlotId;
  /** trial name — Meditation, Reading, Labor... */
  label: string;
  /** attribute trained here — Lucidity, Wisdom, Fortitude... */
  attribute: string;
  tab: TrainingType;
  variant: EyeVariant;
  brand: string;
  /** direction screen route, when one exists */
  screenHref?: string;
  screenLabel?: string;
}

/** All six training lights — sky + abyss included, never just four.
 * Labels are trial names; each carries its attribute. */
export const RITES: RiteDef[] = [
  { slot: "air", label: "Meditation", attribute: "Lucidity", tab: "meditation", variant: "buddy", brand: "#22e06a", screenHref: "/meditation", screenLabel: "Meditate now" },
  { slot: "water", label: "Reading", attribute: "Wisdom", tab: "reading", variant: "hero", brand: "#0066ff" },
  { slot: "earth", label: "Labor", attribute: "Fortitude", tab: "labor", variant: "foundry", brand: "#cc00ff" },
  { slot: "fire", label: "Exercise", attribute: "Overcoming", tab: "exercise", variant: "cult", brand: "#FFE600" },
  { slot: "abyss", label: "Failure", attribute: "Rebirth", tab: "failure", variant: "vanguard", brand: "#ff0066" },
  { slot: "sky", label: "Transcend", attribute: "Transcendence", tab: "transcend", variant: "empire", brand: "#44ffff", screenHref: "/transcend", screenLabel: "Transcend now" },
];

export function riteBySlot(slot: MandalaSlotId): RiteDef {
  return RITES.find((r) => r.slot === slot) ?? RITES[0];
}

function fmtWhen(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function CastRow({ cast }: { cast: TrainingCast }) {
  const mins = cast.durationSeconds != null ? Math.round(cast.durationSeconds / 60) : null;
  // Locale date strings render client-only: server locale can differ.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#1a0b0b]/10 py-2 text-left last:border-0">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-[#1a0b0b]">
          {cast.config.form ?? "—"}
          <span className="ml-2 font-mono text-[11px] font-normal text-[var(--color-caption)]">
            {mins != null ? `${mins}m` : "mark"}
            {cast.status === "abandoned" ? " · abandoned" : ""}
          </span>
        </p>
        {cast.config.note && (
          <p className="truncate text-xs text-[var(--color-text-muted)]">{cast.config.note}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {cast.config.record && (
          <span className="rounded-full border border-[#1a0b0b]/20 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-[var(--color-text-muted)]">
            {cast.config.record}
          </span>
        )}
        <span className="font-mono text-[10px] text-[var(--color-caption)]">{mounted ? fmtWhen(cast.castAt) : ""}</span>
      </div>
    </div>
  );
}

function useRiteStats() {
  const casts = useTrainingLog((s) => s.casts);
  return {
    casts,
    stats: useMemo(
      () =>
        RITES.map((rite) => {
          const rc = riteCasts(casts, `trials/training/${rite.tab}`);
          return { rite, count: rc.length, streak: computeStreak(rc), seated: totalSeatedMinutes(rc), casts: rc };
        }),
      [casts],
    ),
  };
}

/** The select wheel — shrine picker, dialog tongue: the six lights +
 * MeyGOD, selected enthroned center, the rest flanking. Lives above
 * the mandala. Null/sun focus enthrones MeyGOD (the /trials default). */
export function RitePicker({ focus }: { focus: MandalaSlotId | "sun" | null }) {
  const { casts, stats } = useRiteStats();
  const eyeMotion = toEyeMotion(useTheme((s) => s.motion));
  const allSeated = Math.round(totalSeatedMinutes(casts));
  const items = [
    ...stats.map((s) => ({
      key: s.rite.slot,
      label: s.rite.label,
      variant: s.rite.variant,
      brand: s.rite.brand,
      href: `/trials/${SLOT_SLUGS[s.rite.slot]}`,
      stat: `${s.streak}d · ${Math.round(s.seated)}m`,
    })),
    { key: "god", label: "Power", variant: "god" as const, brand: "#ff0606", href: "/trials", stat: `${allSeated}m total` },
  ];
  const selectedKey = focus == null || focus === "sun" ? "god" : focus;
  const selected = items.find((i) => i.key === selectedKey) ?? items[0];
  const rest = items.filter((i) => i.key !== selectedKey);

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2" role="tablist" aria-label="Training rites">
      <div className="flex flex-1 items-center justify-around">
        {rest.slice(0, 3).map((item) => (
          <Link
            key={item.key}
            href={item.href}
            role="tab"
            aria-selected="false"
            aria-label={`${item.label} — ${item.stat}`}
            title={`${item.label} — ${item.stat}`}
            className="flex flex-col items-center gap-1 px-0 transition-transform hover:-translate-y-0.5 sm:px-1"
          >
            <span className="block w-9 sm:w-12">
              <MeyEye variant={item.variant} fluid glow={false} motion={eyeMotion} label={item.label} />
            </span>
            <span className="text-center font-mono text-[9px] uppercase leading-tight tracking-wide text-[var(--color-text-muted)] sm:text-[10px]">
              {item.label}
            </span>
          </Link>
        ))}
      </div>
      <div className="relative flex w-20 shrink-0 flex-col items-center pb-6 sm:w-[104px]" role="tab" aria-selected="true" aria-label={`${selected.label} — ${selected.stat}`}>
        <span className="nav-sigil block w-full" style={{ filter: `drop-shadow(0 0 12px ${selected.brand}59)` }}>
          <MeyEye
            variant={selected.variant}
            fluid
            float={false}
            bodyMotion="still"
            glow={selected.brand}
            sticker={{ width: 6, edgeWidth: 12 }}
            motion={eyeMotion}
            label={selected.label}
          />
        </span>
        <TagBox color="red" size="md" tint={selected.brand} className="absolute bottom-0 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap">
          {selected.label}
        </TagBox>
      </div>
      <div className="flex flex-1 items-center justify-around">
        {rest.slice(3).map((item) => (
          <Link
            key={item.key}
            href={item.href}
            role="tab"
            aria-selected="false"
            aria-label={`${item.label} — ${item.stat}`}
            title={`${item.label} — ${item.stat}`}
            className="flex flex-col items-center gap-1 px-0 transition-transform hover:-translate-y-0.5 sm:px-1"
          >
            <span className="block w-9 sm:w-12">
              <MeyEye variant={item.variant} fluid glow={false} motion={eyeMotion} label={item.label} />
            </span>
            <span className="text-center font-mono text-[9px] uppercase leading-tight tracking-wide text-[var(--color-text-muted)] sm:text-[10px]">
              {item.label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** The focused rite in full — title + record card. Only mounted on
 * rite pages; the /trials default shows history instead. Mock data. */
export default function RiteRecord({
  focus,
  onSeal,
}: {
  focus: MandalaSlotId;
  onSeal: () => void;
}) {
  const { stats } = useRiteStats();
  const [formFilter, setFormFilter] = useState<string>("all");
  const focusedStats = stats.find((s) => s.rite.slot === focus) ?? stats[0];
  const forms = useMemo(
    () => Array.from(new Set(focusedStats.casts.map((c) => c.config.form).filter((f): f is string => !!f))),
    [focusedStats],
  );
  const rows = focusedStats.casts.filter((c) => formFilter === "all" || c.config.form === formFilter);

  return (
    <div>
      <h2 className="section-title text-center">The {focusedStats.rite.label} record</h2>
      <p className="section-subtitle">
        Every light&apos;s chain above — {focusedStats.rite.label.toLowerCase()} in full. Mock archive, frontend only.
      </p>
      <div className="landing-card mt-6 p-5 text-left" style={{ borderTop: `8px solid ${focusedStats.rite.brand}` }}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">The Record</p>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-[family-name:var(--font-heading)] text-2xl font-bold uppercase">
                {focusedStats.rite.label}
              </h3>
              <TagBox color="red" size="sm" tint={focusedStats.rite.brand}>
                {focusedStats.rite.attribute}
              </TagBox>
            </div>
          </div>
          <p className="font-mono text-xs text-[var(--color-text-muted)]">
            {focusedStats.streak} day{focusedStats.streak === 1 ? "" : "s"} chain · {Math.round(focusedStats.seated)}m seated
          </p>
        </div>

        {forms.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by form">
            {["all", ...forms].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormFilter(f)}
                aria-pressed={formFilter === f}
                className={formFilter === f ? "btn-burst !px-3 !py-1 text-xs" : "btn-paper !px-3 !py-1 text-xs"}
              >
                {f}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3">
          {rows.length === 0 ? (
            <p className="py-4 text-center text-sm text-[var(--color-text-muted)]">
              Nothing sealed yet — the archive is bare.
            </p>
          ) : (
            rows.slice(0, 12).map((c) => <CastRow key={c.id} cast={c} />)
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={onSeal} className="btn-burst">
            Seal entry
          </button>
          {focusedStats.rite.screenHref && (
            <Link href={focusedStats.rite.screenHref} className="btn-paper">
              {focusedStats.rite.screenLabel} →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
