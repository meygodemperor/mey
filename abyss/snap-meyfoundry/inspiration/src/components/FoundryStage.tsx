"use client";

import { useEffect } from "react";
import MeshPulse from "./MeshPulse";
import BlueprintGrid from "./BlueprintGrid";
import {
  ACCENTS,
  BODY_FONTS,
  FOUNDRY_FONTS,
  HEADING_FONTS,
  LOGO_GLOWS,
  MEY_FONTS,
  VOID_TINTS,
  useFoundryTheme,
} from "../stores/foundryTheme";

/** FoundryStage — applies lab settings as CSS vars + renders backgrounds. */
export default function FoundryStage() {
  const s = useFoundryTheme();

  useEffect(() => {
    const root = document.documentElement;
    const a = ACCENTS[s.accent] ?? ACCENTS[0];
    root.style.setProperty("--font-logo", MEY_FONTS[s.meyFont].var);
    root.style.setProperty("--font-foundry", FOUNDRY_FONTS[s.foundryFont].var);
    root.style.setProperty("--foundry-scale", String(s.foundryScale));
    root.style.setProperty("--foundry-overlap", `${s.foundryOverlap}em`);
    root.style.setProperty("--foundry-spacing", `${s.foundrySpacing}em`);
    root.style.setProperty("--foundry-color", s.foundryColor);
    root.style.setProperty("--font-heading", HEADING_FONTS[s.headingFont].var);
    root.style.setProperty("--font-body", BODY_FONTS[s.bodyFont].var);
    root.style.setProperty("--color-accent", a.a);
    root.style.setProperty("--color-accent-2", a.b);
    root.style.setProperty("--color-bg", VOID_TINTS[s.voidTint].css);
    root.style.setProperty("--mark-glow", LOGO_GLOWS[s.logoGlow]?.css ?? "none");
  }, [s]);

  return (
    <>
      {s.meshEnabled && <MeshPulse settings={s.mesh} enabled />}
      {s.bpEnabled && <BlueprintGrid settings={s.bp} enabled />}
    </>
  );
}
