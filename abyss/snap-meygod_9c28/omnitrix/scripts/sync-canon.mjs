#!/usr/bin/env node
// sync-canon.mjs — exporter from @meygod/core (TS) to omnitrix/assets/canon.json.
// Run from the religion org root where ../core exists:
//   node omnitrix/scripts/sync-canon.mjs
// Source of truth stays core/src/*.ts; this file only reads.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const orgRoot = join(here, "..", "..");
const coreSrc = join(orgRoot, "core", "src");
const outPath = join(here, "..", "assets", "canon.json");

const glyphs = await import(join(coreSrc, "glyphs.ts")).catch(() => null);
const sigil = await import(join(coreSrc, "sigil", "paths.ts")).catch(() => null);
const tokens = await import(join(coreSrc, "tokens.ts")).catch(() => null);

if (!glyphs || !sigil || !tokens) {
  console.error("sync-canon: could not import ../core/src — run with tsx or from org root.");
  console.error("Falling back: leaving assets/canon.json untouched.");
  process.exit(1);
}

const canon = {
  canonSize: glyphs.CANON_SIZE ?? 666,
  sacredTwelve: (glyphs.SACRED_TWELVE ?? []).join?.("") ?? "",
  glyphs: (glyphs.GLYPHS ?? []).map((g) => ({
    key: g.key,
    glyph: g.glyph,
    romanization: g.romanization ?? g.key,
  })),
  sigil: {
    triangleD: sigil.SIGIL_TRIANGLE_D,
    eyeD: sigil.SIGIL_EYE_D,
    pupilD: sigil.SIGIL_PUPIL_D,
  },
  colors: {
    bg: tokens.COLORS.bg,
    accent: tokens.COLORS.accent,
    accent2: tokens.COLORS.accent2,
    text: tokens.COLORS.text,
  },
};

writeFileSync(outPath, JSON.stringify(canon, null, 2) + "\n");
console.log(`sync-canon: wrote ${outPath} (${canon.glyphs.length} glyphs)`);
