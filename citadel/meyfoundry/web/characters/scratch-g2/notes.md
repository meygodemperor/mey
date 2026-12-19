# scratch-g2 — Verdigris Sentinel — design ledger

Brief (owner, overrides reference palette): ORIGINAL hero (not GodEmperor,
not Batman) — deep-green suit, bronze sigil belt, dark ceremonial cape,
sun MeyEye chest emblem, ready-idle stance. Reference used only for
structure: bald bearded sentinel, chest emblem, utility/sigil belt, long
cape, forehead sigil. No copied energy blade/sword/wrist device (those are
the reference hero's signature; omitting them keeps this hero distinct).

## Matcher-first choices (rankParts semantics: slot hard-filter + intent words)

| Intent (slot + words) | Baseline chosen (pieces.ts) | Why |
|---|---|---|
| suit "bodysuit superhero suit" | `suit-white` (bodysuit, coverage .95) | Only procedural full bodysuit; tintable to deep verdigris green via params.color + palette.primary without GLB texture fighting. Ranger/peasant GLB suits rejected: wrong silhouette/material for a clean sentinel suit. |
| emblem "sun eye chest emblem" | `emblem-sun` (Sun MeyEye) | Exact label/shape match (sun-eye, sigil sun); bronze palette for the MeyEye. |
| belt "sigil belt" | `belt-sigil` (Sigil-medallion belt, buckle=sigil, sigil=sun, pouches=1) | Exact match; bronze secondary for the medallion against dark band. |
| cape "ceremonial cape" | `cape-long` (Ceremonial cape, scallops 5) | Exact label match; full flare reads ceremonial vs `cape-classic` narrow. Dark-green palette. |
| beard "beard" | `beard-asset` (asset + mustache) | Richer than procedural `mask-beard`; keeps reference's bearded/bald read (no hair entry = bald). |
| headMark "forehead sigil sun-eye" | `mask-forehead-eye` | Only forehead-mount emblem recipe; bronze palette ties to belt/emblem. |
| pose "ready-idle" (owner) | preset `ready-idle` | UAL2 idle stance per brief; no targets/grips (empty hands, no copied weapons). |

Contrast rule: adjacent layers differ in value/hue — mid deep-green suit
(#124f3e) vs bronze emblem/belt sigil (#a9712e) vs near-black-green cape
(#0c352b/#051a15) vs dark-brown belt band (#2b2118).

Wanted-but-missing: verdigris patina trim recipe (no patina-texture recipe
in catalog; approximated by secondary #2e7d66). Noted, not invented.

## Ledger

- Cycle 0: matcher-first baseline written (above).
- Cycle 1 render (2026-12-14_15-04-52 front/three-quarter): deep-green suit,
  bronze sun MeyEye chest emblem, bronze sigil belt all read; dark cape hangs
  behind (narrow from front under ready-idle — pose geometry, P2, accepted).
  Diffs:
  1. NECK/CAPE | REFERENCE shows cape clasps on chest/shoulders of suit |
     RENDER shows oversized dark-green clasp discs floating on bare neck skin
     (head-closeup + torso-closeup, both sides) | P1 placement artifact.
  2. BEARD | REFERENCE shows full brown beard | RENDER shows near-black
     pointed beard, mustache browner than beard (head-closeup) | P2 colour.
  3. BROWS | REFERENCE shows natural brows | RENDER shows thick white/grey
     brows (head-closeup) | P2 colour/detail.
  4. CAPE FRONT SILHOUETTE | REFERENCE cape billows wide either side |
     RENDER cape mostly hidden behind body from front (ready-idle) | P2.
- Cycle 1 fix (ONE scoped): cape-long params.clasps 1→0. Re-render to verify
  neck discs gone; beard/brows deferred to next cycle if still distracting.
- Cycle 2 (close-up 2026-12-14_15-06-29 head): clasp discs GONE, neck clean.
  Remaining: beard near-black vs brown mustache (P2), white brows (P2/P3),
  cape narrow from front under ready-idle (P2, pose geometry).
- Cycle 2 fix (ONE scoped): beard-asset palette.primary #3a2a1c→#6b4a2f
  (reference brown beard). Brows left as-is (stylized silver read; adding an
  brows asset risks double-thick overlay — recorded P3, non-blocking).
- Best-so-far: cycle-1 baseline (emblem/belt/suit confirmed in torso close-up).
- Cycle 3 (close-up 2026-12-14_15-07-13 head): beard now unified brown,
  matches mustache. No regression. Open: silver brows (P3, stylized read),
  cape narrow from front under ready-idle (P2 pose geometry, cape reads
  fully in side/back views). Zero P0/P1.
- Poster (shots/scratch-g2/poster/poster.png): hero fully framed, not
  cropped; "VERDIGRIS SENTINEL / MEYFOUNDRY · EARTH" lockup clear, no
  collision with pose. Engine framing fine as-is.
- ACCEPT: owner brief items all verified — deep-green suit, bronze sigil
  belt (torso close-up), dark ceremonial cape, bronze sun MeyEye chest
  emblem, ready-idle, forehead sigil, brown beard; original hero (no
  reference blades/wrist device, no red/white GodEmperor palette).
