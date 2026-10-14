"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { MeyFontRole } from "../brands";

/**
 * MeyStageContext — the resolved stage defaults for a brand tree.
 *
 * `MeyShell` derives these from the brand's `stage` config (fonts,
 * effects, density/speed/opacity) and provides them so ambient components like
 * `MeyBackgroundStage` render only what the brand actually needs — no hardcoded
 * catalogs. Explicit props always win over the context.
 */
export interface MeyStageDefaults {
  /** Font role → CSS value (already merged with any stage-level override). */
  fonts: Partial<Record<MeyFontRole, string>>;
  /** Ambient effect ids to render by default. */
  effects: string[];
  density: number;
  speed: number;
  opacity: number;
}

const MeyStageContext = createContext<MeyStageDefaults | undefined>(undefined);

export interface MeyStageProviderProps {
  value: MeyStageDefaults;
  children: ReactNode;
}

export function MeyStageProvider({ value, children }: MeyStageProviderProps) {
  return <MeyStageContext.Provider value={value}>{children}</MeyStageContext.Provider>;
}

/** The active stage defaults, or undefined outside a MeyShell. */
export function useMeyStage(): MeyStageDefaults | undefined {
  return useContext(MeyStageContext);
}
