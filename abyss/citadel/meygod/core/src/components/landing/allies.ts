import type { MeyEyeBrand } from "../../eye";

/**
 * The six directions as ally sections — data, not UI.
 *
 * Deliberately lives in a module WITHOUT `"use client"` so server components
 * (RSC pages) can import and map over it. Values exported from client modules
 * become client references in RSC and are unusable as data.
 */
export interface MeyAllyConfig {
  id: string;
  brand: MeyEyeBrand;
  eyeAccent?: string;
  /** solid brand fill — MeyTagBox tint + glow fallback */
  fill: string;
  /** dot-field tint (brand fill at low opacity) */
  color: string;
  /** very faint section wash — the brand bleeding into the band background */
  tint?: string;
  chip: { glyph: string; planet: string; label: string };
  name: string;
  copy: string;
  side: "left" | "right";
  tag: string;
  allyLabel?: string;
  allyHref?: string;
  stamp?: string;
  dark?: boolean;
}

export const MeyAllies: MeyAllyConfig[] = [
  {
    id: "fire",
    brand: "cult",
    eyeAccent: "#FFE600",
    fill: "#FFE600",
    color: "rgba(255,230,0,0.28)",
    tint: "#FFE60014",
    chip: { glyph: "△", planet: "♂", label: "Fire • West" },
    name: "Challenge",
    copy: "Reborn. Sparks on the line, glory to the bold — weekly trials where covens hold the line together and heroes prove fire.",
    side: "left",
    tag: "Reborn!",
    allyLabel: "Enter MeyCult",
    allyHref: "https://meycult.meyempire.com",
  },
  {
    id: "air",
    brand: "buddy",
    fill: "#22e06a",
    color: "rgba(34,224,106,0.25)",
    tint: "#22e06a12",
    chip: { glyph: "🜁", planet: "☿", label: "Air • North" },
    name: "Meditation",
    copy: "Let go. Four in, four held, four released — the breath pacer trains the hero's first power: stillness inside the Static.",
    side: "right",
    tag: "Let go!",
    allyLabel: "Resupply at MeyBuddy",
    allyHref: "https://meybuddy.meyempire.com",
  },
  {
    id: "water",
    brand: "hero",
    fill: "#0066ff",
    color: "rgba(0,102,255,0.22)",
    tint: "#0066ff10",
    chip: { glyph: "∇", planet: "☾", label: "Water • East" },
    name: "Saga",
    copy: "Flow. Dreams caught at dawn, days written at dusk — the journal is where the hero reads their own becoming.",
    side: "left",
    tag: "Flow!",
    allyLabel: "Join the Tide",
    allyHref: "https://meyhero.meyempire.com",
  },
  {
    id: "earth",
    brand: "foundry",
    fill: "#cc00ff",
    color: "rgba(204,0,255,0.20)",
    tint: "#cc00ff10",
    chip: { glyph: "🜃", planet: "♄", label: "Earth • South" },
    name: "Trials",
    copy: "Build. MeySigils, seals, and altar gear made physical — what is sworn here is built to last. Hero training walks these trials next.",
    side: "right",
    tag: "Build!",
    allyLabel: "Forge at MeyFoundry",
    allyHref: "https://meyfoundry.meyempire.com",
  },
  {
    id: "sky",
    brand: "empire",
    eyeAccent: "#44ffff",
    fill: "#44ffff",
    color: "rgba(68,255,255,0.20)",
    tint: "#44ffff10",
    chip: { glyph: "○", planet: "♃", label: "Sky • Up" },
    name: "Transcend",
    copy: "Look up! Beyond training, the sky cultivates what is special to you — name your power, feed it daily, watch it wake.",
    side: "left",
    tag: "Look up!",
    stamp: "Powers waking",
  },
  {
    id: "abyss",
    brand: "vanguard",
    fill: "#ff0066",
    color: "rgba(255,0,102,0.22)",
    tint: "#ff006610",
    chip: { glyph: "▽", planet: "♇", label: "Abyss • Down" },
    name: "Citadel",
    copy: "SAVE. A closer circle than any feed — bring your journey and your struggles; here heroes hold each other. MeyHero is the open sky; the Citadel is the hearth.",
    side: "right",
    tag: "SAVE!",
    allyLabel: "The MeyVanguard waits",
    allyHref: "https://meyvanguard.meyempire.com",
    dark: true,
  },
];
