"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MeyEye, type EyeVariant } from "@/eye";
import { toEyeMotion, useTheme } from "@/lib/store";
import ThemeStage from "./ThemeStage";
import CustomizeTab from "./CustomizeTab";
import { Navbar, Footer } from "./Chrome";
import { ALLIES } from "./LandingSections";
import { DotsSeal, TagBox } from "./comic";
import { useTrainingLog } from "@/lib/trials/log";
import { computeStreak, riteCasts, totalSeatedMinutes } from "@/lib/trials/log-stats";

export type DirectionId = "fire" | "air" | "water" | "earth" | "sky" | "abyss" | "sun";

interface DirectionCopy {
  variant: EyeVariant;
  brand: string;
  name: string;
  tag: string;
  copy: string;
  chip: { glyph: string; planet: string; label: string };
}

/** The sun at center: /hero keeps the god-eye, no nav swap. */
const SUN: DirectionCopy = {
  variant: "god",
  brand: "#ff0606",
  name: "Hero",
  tag: "Wake up!",
  copy: "Wake up. The sun at the center — every hero is mine to wake.",
  chip: { glyph: "☀", planet: "☉", label: "Sun • Center" },
};

const SIT_MINUTES = [5, 10, 20, 30, 60];

function fmtClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** The air sit — duration chips + start/stop timer, Bodhi's shape
 * reskinned. Finishing seals a completed mock cast with the real
 * duration; stopping early seals it abandoned. Mock only. */
function AirSession({ brand }: { brand: string }) {
  const seal = useTrainingLog((s) => s.seal);
  const casts = useTrainingLog((s) => s.casts);
  const [minutes, setMinutes] = useState(10);
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(minutes * 60);
  const endAtRef = useRef(0);
  const targetRef = useRef(minutes * 60);

  const mine = riteCasts(casts, "trials/training/meditation");
  const streak = computeStreak(mine);
  const seated = totalSeatedMinutes(mine);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const left = Math.max(0, (endAtRef.current - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0) {
        clearInterval(id);
        const t = Date.now();
        seal({
          spellKey: "trials/training/meditation",
          status: "completed",
          castAt: t - targetRef.current * 1000,
          endedAt: t,
          durationSeconds: targetRef.current,
          config: { duration: String(targetRef.current / 60), form: "breath", record: "steady", note: "sat on the screen" },
        });
        setRunning(false);
      }
    }, 500);
    return () => clearInterval(id);
  }, [running, seal]);

  const start = () => {
    targetRef.current = minutes * 60;
    endAtRef.current = Date.now() + minutes * 60_000;
    setRemaining(minutes * 60);
    setRunning(true);
  };
  const stop = () => {
    const sat = Math.round(targetRef.current - remaining);
    const t = Date.now();
    seal({
      spellKey: "trials/training/meditation",
      status: "abandoned",
      castAt: t - sat * 1000,
      endedAt: t,
      durationSeconds: sat >= 60 ? sat : null,
      config: { duration: String(minutes), form: "breath", record: "heavy", note: "left the cushion early" },
    });
    setRunning(false);
    setRemaining(minutes * 60);
  };

  return (
    <div className="landing-card mx-auto mt-10 max-w-xl p-5 text-center" style={{ borderTop: `8px solid ${brand}` }}>
      <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">The Sit</p>
      <div className={`mt-2 font-[family-name:var(--font-score)] text-6xl leading-none text-[#1a0b0b] ${running ? "animate-pulse" : ""}`}>
        {fmtClock(remaining)}
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Duration">
        {SIT_MINUTES.map((m) => (
          <button
            key={m}
            type="button"
            disabled={running}
            onClick={() => { setMinutes(m); setRemaining(m * 60); }}
            aria-pressed={minutes === m}
            className={minutes === m ? "btn-burst !px-3 !py-1 text-xs" : "btn-paper !px-3 !py-1 text-xs"}
          >
            {m}m
          </button>
        ))}
      </div>
      <div className="mt-4">
        {running ? (
          <button type="button" onClick={stop} className="btn-paper">
            Leave the cushion
          </button>
        ) : (
          <button type="button" onClick={start} className="btn-burst">
            Begin the sit
          </button>
        )}
      </div>
      <p className="mt-3 font-mono text-[11px] text-[var(--color-text-muted)]">
        {streak} day{streak === 1 ? "" : "s"} chain · {Math.round(seated)}m seated ·{" "}
        <Link href="/trials/meditation" className="underline">full record →</Link>
      </p>
    </div>
  );
}

/** Scaffold shell for the 7 direction pages: theme + nav + mini-hero + footer. */
export default function DirectionPage({ directionId }: { directionId: DirectionId }) {  const [customizing, setCustomizing] = useState(false);
  const eyeMotion = toEyeMotion(useTheme((s) => s.motion));
  const config: DirectionCopy =
    directionId === "sun"
      ? SUN
      : (ALLIES.find((a) => a.id === directionId) ?? {
          variant: "god" as EyeVariant,
          brand: "#ff0606",
          name: directionId,
          tag: "",
          copy: "",
          chip: { glyph: "", planet: "", label: "" },
        });
  return (
    <>
      <ThemeStage />
      <Navbar />
      <main className="relative z-10">
        <section id="top" className="section--hero relative z-10 mx-auto w-full max-w-[1200px] px-6">
          <div className="w-full text-center">
            <div className="relative mx-auto w-[200px] sm:w-[280px]">
              <DotsSeal color={config.brand} className="inset-[-12%]" />
              <div className="relative z-10 w-full">
                <MeyEye
                  variant={config.variant}
                  fluid
                  float
                  bodyMotion="full"
                  glow={config.brand}
                  motion={eyeMotion}
                  label={`${config.name} — ${config.tag}`}
                />
              </div>
            </div>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              {config.chip.glyph} {config.chip.label} {config.chip.planet}
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-heading)] text-5xl font-bold uppercase sm:text-6xl">
              {config.name}
            </h1>
            {config.tag && (
              <div className="mt-3">
                <TagBox color="red">{config.tag}</TagBox>
              </div>
            )}
            <p className="mx-auto mt-4 max-w-xl text-base text-[var(--color-text-muted)]">
              {config.copy}
            </p>
            {directionId === "air" && <AirSession brand={config.brand} />}
            <div className="mt-8">
              <Link href="/" className="btn-paper">
                ← Back to MeyGOD
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer onCustomize={() => setCustomizing(true)} />
      {customizing && <CustomizeTab onClose={() => setCustomizing(false)} />}
    </>
  );
}
