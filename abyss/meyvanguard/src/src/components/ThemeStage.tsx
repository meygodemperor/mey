"use client";

import { useEffect } from "react";
import BackgroundStage from "./BackgroundStage";
import {
  BODY_FONTS,
  DEFAULT_THEME,
  HEADING_FONTS,
  HERO_FONTS,
  LOGO_GLOWS,
  MEY_FONTS,
  VOID_TINTS,
  useTheme,
} from "@/lib/store";

/** ThemeStage — applies Customize settings as CSS vars + renders backgrounds. */
export default function ThemeStage() {
  const s = useTheme();

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--font-hero", (HERO_FONTS[s.heroFont] ?? HERO_FONTS[DEFAULT_THEME.heroFont]).var);
    root.style.setProperty("--hero-scale", String(s.heroScale));
    root.style.setProperty("--hero-overlap", `${s.heroOverlap}em`);
    root.style.setProperty("--hero-spacing", `${s.heroSpacing}em`);
    if (s.heroColor) root.style.setProperty("--hero-color", s.heroColor);
    else root.style.removeProperty("--hero-color");
    root.style.setProperty("--font-logo", (MEY_FONTS[s.meyFont] ?? MEY_FONTS[DEFAULT_THEME.meyFont]).var);
    root.style.setProperty("--font-heading", (HEADING_FONTS[s.headingFont] ?? HEADING_FONTS[DEFAULT_THEME.headingFont]).var);
    root.style.setProperty("--font-body", (BODY_FONTS[s.bodyFont] ?? BODY_FONTS[DEFAULT_THEME.bodyFont]).var);
    root.style.setProperty("--color-accent", s.accent);
    root.style.setProperty("--color-primary", s.accent);
    root.style.setProperty("--color-accent-2", s.accent2);
    root.style.setProperty("--color-gold", s.accent2);
    root.style.setProperty("--color-bg", (VOID_TINTS[s.voidTint] ?? VOID_TINTS[DEFAULT_THEME.voidTint]).bg);
    root.style.setProperty("--mark-glow", LOGO_GLOWS[s.logoGlow]?.css ?? "none");
  }, [s]);

  return <BackgroundStage />;
}
