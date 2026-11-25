"use client";

import { useEffect } from "react";
import BackgroundStage from "./BackgroundStage";
import {
  BODY_FONTS,
  DEFAULT_THEME,
  HEADING_FONTS,
  HERO_FONTS,
  LIGHT_TINTS,
  LOGO_GLOWS,
  MEY_FONTS,
  RANK_FONTS,
  useTheme,
} from "@/lib/store";

/** ThemeStage — applies Customize settings as CSS vars + renders backgrounds. */
export default function ThemeStage() {
  const s = useTheme();

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--font-hero", (HERO_FONTS[s.heroFont] ?? HERO_FONTS[DEFAULT_THEME.heroFont]).var);
    root.style.setProperty("--font-rank", (RANK_FONTS[s.rankFont] ?? RANK_FONTS[DEFAULT_THEME.rankFont]).var);
    root.style.setProperty("--font-score", (RANK_FONTS[s.scoreFont] ?? RANK_FONTS[DEFAULT_THEME.scoreFont]).var);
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
    root.style.setProperty("--color-bg", (LIGHT_TINTS[s.lightTint] ?? LIGHT_TINTS[DEFAULT_THEME.lightTint]).bg);
    root.style.setProperty("--mark-glow", LOGO_GLOWS[s.logoGlow]?.css ?? "none");
  }, [s]);

  return <BackgroundStage />;
}
