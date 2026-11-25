import { createContext, useContext, useState } from "react";
import { cn } from "@meygod/core";
import type { BreathStep } from "./useMeditationSession";

export type PatternKey = "none" | "box" | "478" | "simple" | "custom";

export const PRESET_PATTERNS: Record<"box" | "478" | "simple", BreathStep[]> = {
  box: [
    { phase: "inhale", seconds: 4 },
    { phase: "hold", seconds: 4 },
    { phase: "exhale", seconds: 4 },
    { phase: "hold", seconds: 4 },
  ],
  "478": [
    { phase: "inhale", seconds: 4 },
    { phase: "hold", seconds: 7 },
    { phase: "exhale", seconds: 8 },
  ],
  simple: [
    { phase: "inhale", seconds: 4 },
    { phase: "exhale", seconds: 6 },
  ],
};

export const PATTERN_LABEL: Record<PatternKey, string> = {
  none: "None",
  box: "Box",
  "478": "4-7-8",
  simple: "Simple",
  custom: "Custom",
};

/**
 * Duration suggestions in minutes. Defaults for a user with no history; when
 * the DB lands, personalise from the user's meditation records. No selection
 * infers ∞ (open-ended).
 */
export const DEFAULT_DURATIONS = [1, 5, 10, 20, 60];

/** Arc positions (degrees from 12 o'clock) — kept inside the side elements. */
export const TIME_ANGLES = [-48, -24, 0, 24, 48];

export const ELEMENTS_LEFT = ["Air", "Earth"];
export const ELEMENTS_RIGHT = ["Water", "Fire"];

function buildCustomPattern(
  inhale: number,
  hold: number,
  exhale: number,
  hold2: number
): BreathStep[] {
  const steps: BreathStep[] = [];
  if (inhale > 0) steps.push({ phase: "inhale", seconds: inhale });
  if (hold > 0) steps.push({ phase: "hold", seconds: hold });
  if (exhale > 0) steps.push({ phase: "exhale", seconds: exhale });
  if (hold2 > 0) steps.push({ phase: "hold", seconds: hold2 });
  return steps.length
    ? steps
    : [
        { phase: "inhale", seconds: 4 },
        { phase: "exhale", seconds: 4 },
      ];
}

export function buildPattern(
  key: PatternKey,
  cIn: number,
  cHold: number,
  cOut: number,
  cHold2: number
): BreathStep[] | null {
  if (key === "none") return null;
  if (key === "custom") return buildCustomPattern(cIn, cHold, cOut, cHold2);
  return PRESET_PATTERNS[key];
}

export const chipCls = (active: boolean) =>
  cn(
    "rounded-lg border px-3 py-1.5 text-xs font-medium uppercase tracking-wider transition-colors",
    active
      ? "border-accent/40 bg-accent/10 text-text"
      : "border-line text-text-muted hover:bg-accent/5 hover:text-text"
  );

export const inputCls =
  "w-16 rounded-lg border border-line bg-black/40 px-2 py-1.5 text-center text-sm text-text tabular-nums outline-none focus:border-accent/50";

export interface BodhiConfigValue {
  minutes: number | null;
  patternKey: PatternKey;
  customMinutes: string;
  cIn: number;
  cHold: number;
  cOut: number;
  cHold2: number;
  setMinutes: (m: number | null) => void;
  /** Toggle a duration on/off — selecting the selected one returns to ∞. */
  pickMinutes: (m: number | null) => void;
  setPatternKey: (k: PatternKey) => void;
  setCustomMinutes: (s: string) => void;
  setCIn: (n: number) => void;
  setCHold: (n: number) => void;
  setCOut: (n: number) => void;
  setCHold2: (n: number) => void;
}

const BodhiConfigContext = createContext<BodhiConfigValue | null>(null);

export function BodhiConfigProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [minutes, setMinutes] = useState<number | null>(null);
  const [patternKey, setPatternKey] = useState<PatternKey>("box");
  const [customMinutes, setCustomMinutes] = useState("30");
  const [cIn, setCIn] = useState(4);
  const [cHold, setCHold] = useState(4);
  const [cOut, setCOut] = useState(4);
  const [cHold2, setCHold2] = useState(4);

  const pickMinutes = (m: number | null) =>
    setMinutes((cur) => (cur === m ? null : m));

  const value: BodhiConfigValue = {
    minutes,
    patternKey,
    customMinutes,
    cIn,
    cHold,
    cOut,
    cHold2,
    setMinutes,
    pickMinutes,
    setPatternKey,
    setCustomMinutes,
    setCIn,
    setCHold,
    setCOut,
    setCHold2,
  };

  return (
    <BodhiConfigContext.Provider value={value}>
      {children}
    </BodhiConfigContext.Provider>
  );
}

export function useBodhiConfig(): BodhiConfigValue {
  const ctx = useContext(BodhiConfigContext);
  if (!ctx) {
    throw new Error("useBodhiConfig must be used within BodhiConfigProvider");
  }
  return ctx;
}
