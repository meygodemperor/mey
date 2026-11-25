# AGENTS.md — MeyGOD inspiration (technical handbook)

Next.js design lab (port 3102). No backend, no login. Fully standalone:
MeyEye is vendored byte-identical under `src/eye/` + `src/sigils/` (see
`src/eye/VENDORED.md`), MeyQR under `src/qr/` (see `src/qr/VENDORED.md`),
because Turbopack cannot resolve linked packages outside the project
root. Lock the look here, then build `ascension/` to match.

Canon lives in `meygod/canon/` (VOICE + SYMBOLISM + LORE + THEME) — read it
before any lore, copy, naming, or section work. Precedence: origin (frozen)
→ canon (interpretation) → this lab (derivation).

## Layout (beyond the shell)

- `src/components/comic.tsx` — TagBox, DotsSeal, Reveal, Ticker.
- `LandingSections.tsx` — profile-card hero (kept stack + stat sheet + QR,
  no alternates) + ProofStrip + TenetsTicker + 6 AllySections (statue
  MeyEyes, brand dots/glow/tags, alternating split) + folded teasers
  (breath/dream/trails/trial/powers/communion) + Debrief. CodeStrip retired.
- `PrintField.tsx` — Letterpress Rain + Kirby Crackle on one shared canvas
  (DPR-capped, static print state when motion off).
- Buttons: `.btn-burst` (default) / `.btn-paper` / `.btn-stamp`. Dots:
  `.dots-*` family. Motion: sfx-pop, panel wipe, ticker, shake, wobble —
  all gated, reduced-motion safe.

## Iron rules (override everything else)

- **Verify with `typecheck` ONLY (`pnpm typecheck`).** NEVER `pnpm dev`,
  NEVER `pnpm build`, NEVER `pnpm start`, NEVER background servers, NEVER
  curl smoke-test loops. Dev/build burn the machine and are forbidden.
- **NEVER use `pkill`.** It is broken on this machine and freezes the whole
  PC. If a stray process needs dying, report its PID to the human instead.
- **NEVER mute a sigil's color.** No `opacity-*`, no `grayscale`, no faded/
  dimmed state on any `MeyEye` — selected or not, flank or center. De-emphasis
  is position/size/glow only; every sigil renders full-color, always.

## Runbook

```bash
pnpm install
pnpm typecheck
```

## Layout

- `src/app/layout.tsx` — superhero Google-font vars (GOD display: Anton /
  Archivo Black / Alfa Slab / Bebas / Bricolage / Unbounded; Mey: Chakra
  Petch + Orbitron / Audiowide / Michroma; headings Cinzel; body Outfit).
- `src/app/globals.css` — light theme (white void, blood-red accent) +
  section/card/glass primitives + viewport-ambient FX CSS.
- `src/lib/store.ts` — zustand+persist theme store (`meygod-theme-v1`).
- `src/components/ThemeStage.tsx` — applies store as CSS vars, renders BG.
- `src/components/BackgroundStage.tsx` — viewport-ambient FX only; backgrounds
  never take x/y from elements. 11 FX: rays/speedlines/embers/wind/clouds +
  letterpress/kirby/benday/burst/offregister/caption.
- `src/components/CustomizeTab.tsx` — slide-in panel; copy-setup freezes a direction.
- `src/components/Chrome.tsx` — shrine nav (breaching stickered god-eye
  center, 6 labeled statue sigils; bottom bar on mobile) + Footer (holds
  Customize + Begin buttons).
- `src/components/LandingSections.tsx` — Comic Cover hero (MeyEye + wordmark) +
  ProofStrip / Code / Night Watch / Watchtower / Field Manual / Debrief teasers.
  Section names wear direction epithets (Fire△/Earth■/Void○/Water∇/Air● chips);
  lore words themselves (Creed, Vigil, gates, tenets) are never renamed.
- `public/logo.svg` — copy of `origin/landing/logo.svg`, metadata icons only.
  3D is abandoned; do not add three.js to this tree.
