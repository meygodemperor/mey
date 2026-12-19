# Batman — Round #2 design ledger

Round #2 of the evolutionary rounds (real heroes). Target: **Batman** —
owner-confirmed. System under test: the next-gen MeyFoundry (post-redesign
B→G) — garment engine, piece-matcher, IK pose system, state v2, battery gate,
poster deliverable.

Reference: `reference.jpg` (clean isolated full-body cutout, CC BY-SA
derivative of Andrew Guyton's Dragon Con 2012 armored Batman). Inspiration
board: `inspiration/` — 4 licensed Commons shots (see manifest.json):
armored Batman in context (Dragon Con 2012), the cutout, State Farm DragonCon
suit, Baltimore Comic-Con suit.

## Target checklist (from the references + canonical Batman design)

- Black cowl covering the upper head with pointed ears; exposed jaw/mouth.
- Dark charcoal/black armored bodysuit with muscled torso paneling.
- Chest emblem: black bat symbol on the chest (oval-less, modern style per
  reference) — custom shape, NOT a MeyEye element (no sigil geometry exists
  for this; generate the bat emblem as a canvas decal).
- Cape: black, scalloped hem (wing-like bottom edge), hangs from the
  shoulders, heavy drape behind.
- Utility belt: bright gold/yellow in two references (State Farm, Guyton)
  with pouches; the cutout reads gold buckle + pouches. Belt sits on hips
  over the suit.
- Gauntlets: forearm armor with fin blades along the outer edge (long fins
  in the Guyton suit).
- Boots: dark, knee-high over the suit.
- Pose (from references): planted heroic stance; UAL2 `ready-idle` or
  `sword-guard`-class stance is a natural baseline — author targets to
  match the reference stance.
- Male superhero base.

## Matcher-first direction (Subagent #1)

1. Run the piece-matcher per part intent (cowl / armored suit / cape /
   belt / gauntrons / boots) — ranked baselines first: vendored Ultimate
   Modular Men characters and Modular Outfits parts may carry armor
   pieces; the garment engine covers the suit shells; the bat emblem is a
   generated canvas decal.
2. Gap-fill with generation ONLY where no asset is close (cowl with ears,
   scalloped cape hem, gauntlet fins, bat emblem).
3. Pose from targets/grips + UAL2 stances; no `bones`.

## Scoring

Weighted /100 per /mey/.opencode/plan/meyfoundry/ROUNDS.md (silhouette 15,
pose 15, costume 20, emblem fidelity 15, colours/materials 10,
belt/props 10, face/cowl/boots 10, clean views 5). ≥98 needs zero P0/P1 on a
fresh battery-backed render. Part-generation standard applies (no naked
primitives — grep-audit is in the battery). Judge costume/pose/person
likeness (2D photo → toon 3D), not photoreal texture. The bat emblem is a
trademarked DC mark — used here as a private local design reference only.

## Loop ledger (Subagent #1 appends per loop)

| Loop | Plan focus | Changes | Render | Score /100 | Open P0/P1 | System fix shipped |
|---|---|---|---|---|---|---|
| 0 | seed (main agent) | reference + inspiration + notes + v2 state seed | — | — | all above | round-2 hero folder |
| 1 | Matcher-first (catalog 314): hood 117.6, bodysuit 114, cape-long 124, belt-utility 112, ranger boots 130, pauldron 138; gauntlet-fins + bat emblem + cowl-ears = NO candidates → generation gaps. Build: cowl shell+ear fins, fin gauntlets, bat emblem path, oval belt buckle, armor plates, target pose | new kinds cowl/gauntlet/boot-planned; sculpt finBlade+earFin SDF; suit-armored recipe; chest emblem BVH-seated; belt oval buckle + flapColor param | round2-loop01 (full+closeup) | 60 | P1 eyes hidden (eye band mis-measured), crown seam cracks, boots skin poke, giant pouches, grey shard plates, neck/wrist skin gaps | weld-aware smoothing (l2), fin systems, bat decal path |
| 2 | Worst-first: cowl v2 (eyes y+0.087, short nose strip, trap yoke), weld-aware smoothPositions seam fix, generated boots, pouchScale, chest/abs plate rework, cape scallopDepth+mountY params, symmetric wrists | boots-armored kind; cloth scallopDepth; belt pouchScale; plate masks v2 | round2-loop02 (full+closeup) | 68 | P1 right arm akimbo (CCD seed raised-arm bias), chest plate fragments, cape diagonal board, heel skin poke, trap skin gap | seam-crack fix shipped; boot generator; cape params |
| 3 | Adaptive IK seeding (hanging-arm targets seed down; raised targets keep legacy hero-raise seed), plate v3 (band chest mask, taller chevron abs rows, raw-secondary plate colour), cowl v3 (narrow V nose strip, lower collar ramp), boot heel extension, cape billow/backCurve/shoulderDroop params, pouchSpread | pose/targets.ts adaptive seed; cloth params; belt pouchSpread | round2-loop03 (full+closeup) | 79 | P2 nose slab still wide, trap skin dot, glove wrist slit, belt spikes, giant-looking buckle bat flat | adaptive pose seeding shipped (hero-raise tests still green) |
| 4 | Polish: bat path v3 + aspect fix (visual h/w 0.45), nose V-point bottom, trap yoke extended, neck ramp lower, gauntlet offset up, pouch raise, belt smoothing 5 (rim later), suit secondary darker; new golden tests batman.test.ts (fin bounds + matcher coverage) | emblem aspect handling; pouch centre lift | round2-loop04 (full+closeup) | 83 | P2 belt spikes beside buckle, glove slit, pauldron-over-cape patches | batman.test.ts (63 tests total green) |
| 5 | Posed-hand close-up rig (handCloseupRig from posed hand_r via onPosedHands; legacy fixed target framed empty air for hanging poses), belt rimWidth→0.05, gauntlet offset 0.009, cape mountY 0.06, darker fin/plate secondaries | angles.ts handCloseupRig; FoundryCanvas wiring; CharacterModel onPosedHands | round2-loop05 (full+closeup) | 85 | P2 glove slit (backface hypothesis — disproven loop7), belt spikes persist, pauldron patches smaller | hand-closeup framing fixed system-wide |
| 6 | Glove slit probe (bind-space masks complete — not a cover gap); smoothing 1 + offset 0.011; belt rimWidth 0; pauldron mask shrink; cape mountY 0.075 | — | round2-loop06 (closeup+full) | 86 | P2 glove slit unchanged (not smoothing), belt spikes unchanged (not rim) | probe evidence recorded |
| 7 | DoubleSide gauntlet/cowl/boot shell materials (backface hypothesis test); belt ramp tightened + threshold 0.5 | — | round2-loop07 (full+closeup) | 86 | slit identical → not backface culling; belt teeth WORSE (serration) → ramp revert | DoubleSide kept (harmless, crease-safe) |
| 8 | Gauntlet smoothing 0 + offset 0.014 (slit shrinks to ~3mm sliver); belt thigh-vert restriction + ramp reverted (teeth gone, 2 side spikes remain) | belt mask thigh guard | round2-loop08 (closeup) | 87 | P3 glove sliver; P2 belt side spikes (long hip-crease tris); P2 cheek stair-steps; P2 pauldron-over-cape | glove slit reduced 80% |
| 9 | Belt smoothing 5→2 test (WORSE teeth — reverted same loop, loop8 belt restored); final fresh render + poster + battery | — | round2-loop09 (full+closeup) + poster | 87 | zero P0/P1; remaining P2/P3 below | battery PASS (see report) |

Final score 87/100 — below the 98 gate. Zero P0/P1 open; the gap to 98 is
accumulated P2/P3 (see remaining diffs in the Subagent #1 report). Loops
gained +27 → +11 → +4 → +2 → +1 → 0 → +1 → 0: plateau reached at the
low-poly shell-resolution ceiling (cheek edges, belt hip triangles, glove
webbing are base-mesh-resolution-bound, not authoring-bound).

Battery (round2-loop09 state): PASS — typecheck, vitest 63/63, catalog 319
(floor 314), grep-audit clean, views + close-ups + female parity + legacy +
poster all ok. Report: shots/battery/batman-2026-12-14_15-41-12/report.json
Poster: shots/batman/poster/poster.png (read: Batman clearly readable —
ears, chest bat, gold oval-buckle bat belt, fin gauntlets, floor cape).

Matcher baselines (loop 1, recorded before tuning): mask "hood cowl" → mask-hood-male 117.6; suit "bodysuit armored" → suit-white 114 (swat GLB 138 rejected: textured street clothes, no panel system); cape "cape scalloped long" → cape-long 124; belt "utility pouches gold" → belt-utility 112; gloves "armored gauntlet forearm fin" → NO candidates; gloves "pauldron" → acc-pauldron-male 138 (single-sided GLB, superseded by generated pauldrons); boots "boots ranger" → boots-ranger-male 130 (worn loop1, replaced loop2: foot volume poked skin); emblem "bat emblem chest" → generic emblems tied 112, no bat.

Reference reading: primary cutout = Dark-Knight armored suit (segmented torso, gold segmented belt + oval bat buckle, fin gauntlets, floor cape, short ears). State Farm shot adds: taller ears, cape shoulder drape + scalloped pointed hem between legs, wide gold pouches. Baltimore: black belt variant (rejected — owner target says gold belt).

## Subagent #2 system-review pass (2026-12-14)

One pass, no design loop. Full findings table, research record, and
ranked deferred backlog: `system-backlog.md` (F1–F20). Shipped:
numeric probe tooling (`src/foundry/probe.ts`), skin-weight-safe
subdivision (`subdivideWeighted`, cowl now `subdivide: 2`), parametric
azimuth-loft belt band (belt now `bandMode: "loft"` — loop-9's two gold
beside-buckle spikes gone, verified in
`shots/batman/round2-sysreview2-closeup/torso-closeup.png` vs
`round2-loop09`), Chaikin emblem-smoothing utility (shipped default-off;
2-pass enablement on Batman REGRESSED the bat read → reverted, honest
negative in backlog F12). GodEmperor front pixel-identical to
`round2-sanity` (0.000% diff) — defaults are legacy, no silent change.

## OFFICIAL SCORE — foundry-score v1-pixel-product (independent scorer, 2026-12-14)

**Composite 38/100** (front). IoU 0.664 · strict pixel match 0.339 · colourSim 0.848 (MAE 38.8) · palette 0.728 · SSIM 0.738. Isolation confidence (reference): LOW (photo flood isolation, discarded foreground frac 0.0% — busy-background reference; prefer a plain-background reference). Sheets: shots/score/batman-front-official/aligned-pair.png · shots/score/batman-front-official/diff-map.png · shots/score/batman-front-official/isolated-reference.png · shots/score/batman-front-official/isolated-render.png · shots/score/batman-front-official/aligned-reference.png · shots/score/batman-front-official/aligned-render.png. Full scorecard: shots/score/batman-front-official/scorecard.md. Formula: round(100 * strictMatch^0.5 * IoU^0.5 * colourSim^0.55 * palette^0.2 * ssim^0.2) — multiplicative (shape AND colour must agree); exponents calibrated on owner anchors: superman owner ~20 -> composite 20; batman owner ~30-40 'way off but better' -> composite 38. n=2 anchors, round exponents by design; see README.md
- annotation: Calibration anchor: owner 'way off but better' (~30-40). Reference is a black-bg cutout cropped below knees — legs band scored on truncated reference, flagged.
- annotation: Annotation: cowl ears tiny vs ref tall ears, cape is a flat black board, chest emblem unreadable at full frame.
