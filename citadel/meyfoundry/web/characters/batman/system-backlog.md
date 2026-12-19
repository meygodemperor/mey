# Batman round-2 system backlog

Shipped this round:
- Fin-blade SDF system (`finBladeGeometry`/`earFinGeometry` in sculpt.ts) — ears, gauntlet fins, reusable for any finned part.
- Bat canvas-decal path + oval belt buckle (`buckle:"oval"`, `buckleSigil`, `buckleInk`) + belt `flapColor`/`pouchScale` params.
- Cowl generator kind (`mask-cowl`): body-derived head shell, analytic eye/mouth/nose openings, neck collar + trapezius yoke, SDF ear fins.
- Gauntlet generator kind (`gauntlet-fins`): forearm + glove shells, dorsal fin mounts.
- Boot generator kind (`boots-armored`): conforming calf-shaft + foot shells.
- Weld-aware `smoothPositions` (seam-duplicate verts no longer crack shells open).
- Cape params: `scallopDepth`, `mountY`/`mountZ`.
- Chest emblem seated via BVH surface point (was fixed z offset); emblem `w`/`aspect`/`y` params.

Also shipped loops 3-9:
- Adaptive pose seeding (`pose/targets.ts`): hanging wrist targets seed the arm down; raised targets keep the legacy hero-raise seed (golden tests green).
- Cape params `billow`, `backCurve`, `shoulderDroop` (defaults = legacy behaviour).
- Posed-hand close-up rig (`handCloseupRig` in angles.ts + `onPosedHands` through FoundryCanvas): hand-closeup frames the posed wrist for any pose.
- Belt params `pouchSpread`; armor-plate v3 (band chest mask, chevron abs rows, raw-secondary plate colour); DoubleSide shell materials for cowl/gauntlet/boot.
- Golden tests `batman.test.ts` (fin geometry bounds, matcher coverage for gap recipes).

Deferred / open (round-2 close; sysreview pass below supersedes items it shipped):
- Belt band hip-crease spikes: long body-mesh triangles at the front hip make the shell band edge spike beside the buckle (2 points remain at loop8/9 state). A parametric azimuth-loft belt band would remove the class entirely; shell mask tweaks (ramps, thresholds, thigh guards, smoothing) only traded spike shapes. Candidate for Subagent #2 / next belt pass. → **SHIPPED by sysreview (loft band); see below.**
- Glove thumb-web sliver (~3mm skin crescent at hand close-up): bind-space masks probe complete; smoothing/offset/DoubleSide experiments shrank but did not close it. Likely shell-vs-skin divergence at the curled thumb crease in posed space. Low impact (invisible at full view). → bind-space half now formalised (`probeMask`); posed-space half still deferred (sysreview F11).
- Cowl cheek stair-steps: shell edge follows base-mesh triangle boundaries (~8mm tris on the cheek). Subdividing shells would need skin-weight-safe subdivision (naive Loop subdivision corrupts skinIndex) — a weighted-subdivision utility is the real fix, deferred. → **SHIPPED by sysreview (weighted subdivision); see below.** (The duplicate later entry was the same finding — deduped in sysreview.)
- Pauldron tops peek over the cape top edge from behind (~2 grey patches). Cape mountY raised twice; shrinking pauldrons further trades front silhouette. Acceptable layering read (armor over cape, as in primary reference front). → still deferred (sysreview F10, ranked #1 below).
- Armor plates: ellipsoid masks fragment on curved torso; band masks (like abs rows) work better — plate v3 loop 3.
- Belt pouches fixed at ±0.20 spread, 2 pouches only; reference has segmented pouches all round. `pouchSpread` shipped loop 3; `pouchCount` deferred (sysreview F13, ranked #3).
- Selector UI does not yet expose new params (pouchScale, earHeight, finSize, scallopDepth) — recipes are state-authorable; UI slider exposure is a later system pass. → still deferred (sysreview F14).

---

## Subagent #2 system-review pass (2026-12-14, round 2)

One pass, no design loop. Read Subagent #1's ledger (loops 0–9), the
Phase B→G god-emperor ledger, and nextgen-PLAN; ran fresh web research
(below) before finalising fixes. Priority order honoured: (1) numeric
probe tooling, (2) weighted subdivision, (3) parametric belt band,
(4) emblem smoothing utility. All new params default to legacy
behaviour; god-emperor front render is pixel-identical to the same-day
`round2-sanity` baseline (0.000% >12/255 diff) — no silent hero change.

### Shipped this pass

- **Numeric probe tooling** (`src/foundry/probe.ts`): `probeGeometry`
  (Verdict aspect ratio, edge ratio, min angle, max/mean edge,
  degenerate + flipped counts, skin-weight validity), `probeMask`
  (kept/straddle counts + straddle max-edge = stair-step size),
  `summarizeProbe`. Golden tests in `test/probe.test.ts` encode the
  round-2 loop evidence numerically.
- **Weighted subdivision** (`subdivideWeighted` in `garment.ts` +
  `GarmentSpec.subdivide` / extraction `opts.subdivide`): interpolating
  1→4 midpoint subdivision, per-bone skin-weight midpoint blend
  (top-4, renormalised), cached per source. Batman cowl opts in
  (`subdivide: 2`): cheek steps went from loop-9 rectangles to fine
  serration (probe: straddle max-edge exactly halves per level).
- **Parametric azimuth-loft belt band** (`loftBandGeometry` in
  `garment.ts` + belt param `bandMode: "loft"`, default `"shell"`):
  grid cast to the BVH surface per azimuth×row with iterative
  ray-refinement, barycentric skin inheritance (`SurfaceHit` extension
  in `measure.ts`), one azimuth smoothing pass. Batman opts in;
  loop-9's two gold spikes beside the buckle are gone (read in
  `round2-sysreview2-closeup/torso-closeup.png` vs `round2-loop09`).
  Probe both bases: 0 spikes/degenerate/flipped, maxEdge 36/39mm vs
  legacy shell 52/53mm.
- **Emblem path smoothing utility** (`src/foundry/emblem-path.ts`:
  graded Chaikin corner-cutting; params `pathSmooth` on emblems,
  `sigilSmooth` on belt buckles; default 0 = legacy byte-identical).
  **Honest negative:** enabling it at 2 passes on Batman REGRESSED the
  read (bat went blobby at chest + buckle size) — opt-in removed from
  Batman state, utility retained for softer future marks. See F12.
- **Honest bugs caught by the new probes before any render:**
  subdivision v1 missed the centre triangle (×3 not ×4 tris, 4 flipped);
  loft v1 collapsed rows onto silhouette ridges (179/384 degenerate —
  far-target closest-point flaw, fixed by iterative refinement);
  spike metric v1 (edge ratio) missed flat slivers entirely (a
  100×4mm sliver has edge ratio 2) — upgraded to Verdict aspect ratio.

### Findings (exhaustive)

| # | Finding | Evidence | Disposition |
|---|---|---|---|
| F1 | Belt ramp/threshold/smoothing experiments (loops 6–9) cost 4 render cycles; each was a bind-space number | probe: legacy belt maxEdge 52mm (male) / 53mm (female) on a 70mm band — the protruding hip tris | SHIPPED probe + golden belt test |
| F2 | Belt smoothing 5→2 (loop 9) reverted after a render | Same probe delta available pre-render | SHIPPED (F1) |
| F3 | DoubleSide backface hypothesis (loop 7) settled by render | `flipped` count = 0 on bind-space shells would have killed it early; posed folds remain unprobed | SHIPPED probe (bind-space half) |
| F4 | Glove mask-completeness probe was an ad-hoc script (loop 6) | Formalised as `probeMask` (kept/straddle/straddleMaxEdge) | SHIPPED |
| F5 | Cheek/thumb-web resolution ceiling = base mesh (~8mm tris) | straddleMaxEdge halves exactly per subdivision level (golden test) | SHIPPED weighted subdivision; Batman cowl `subdivide: 2` |
| F6 | Belt hip spikes are a body-triangulation class, not a mask-tuning problem | Loft probe: 0 spikes both bases, maxEdge < legacy; loop-9 spikes visually gone | SHIPPED loft band; Batman `bandMode: "loft"` |
| F7 | Loft v1 far-target collapse (179 degenerate) | Probe caught pre-render; iterative near-target refinement fixed | SHIPPED (fixed) |
| F8 | Subdivision v1 missing centre tri (×3, flipped=4) | Probe tri-count ×4 assertion caught pre-render | SHIPPED (fixed) |
| F9 | Edge-ratio metric misses flat slivers (ratio 2.0 on 100×4mm sliver) | Upgraded to Verdict aspect ratio (same sliver ≈14) | SHIPPED |
| F10 | Pauldron-over-cape patches (back view; still in `round2-sysreview2/back.png`) | Visual only; no overlap/depth probe exists | DEFERRED #1: numeric cloth/armour overlap probe + mount interplay |
| F11 | Glove thumb sliver is posed-space divergence; bind-space probes are complete | Loop 6 evidence + `probeMask`; needs FK-posed shell-vs-body distance probe in Node | DEFERRED #2: posed-space gap probe |
| F12 | Bat angularity: Chaikin utility works, but 2 passes on Batman read worse (blobby) | `round2-sysreview` torso vs `round2-loop09` torso, read directly | SHIPPED utility (default off); Batman opt-in REVERTED; DEFERRED decision: 1 pass or curve-authored path |
| F13 | Segmented pouches all round (`pouchCount`) | Loft surface hits now give per-azimuth seating points — cheap next pass | DEFERRED #3 |
| F14 | Selector UI exposes none of the new params | Playbook/UI sweep | DEFERRED #4: UI slider pass (bandMode, subdivide, pouchScale, earHeight, finSize, scallopDepth, pathSmooth) |
| F15 | Matcher gap audit for future heroes (loop 1: cowl/fins/bat had no candidates) | `batman.test.ts` covers round-2 gaps only; no intent-battery regression | DEFERRED #5: intent-battery matcher test |
| F16 | Render cycle (~30–60s) vs probe test (~1–2s file) — probe-first ordering was backwards | Vitest timings this pass; playbook gained probe doctrine | SHIPPED docs; harness unchanged (ready-signal already deterministic) |
| F17 | Playbook/backlog staleness (no probe doctrine; duplicate cheek entries) | This rewrite; costumer playbook updated | SHIPPED docs |
| F18 | Adaptive-IK akimbo arm (loop 2) cost a render | `?debugPose` residuals already numeric pre-round-2; doctrine reinforced | No change needed (pre-existing numeric path) |
| F19 | Cowl eye-band mis-measure (loop 1) | `probeMask` kept/straddle around the eye cut quantifies opening coverage pre-render | SHIPPED (usage in golden tests) |
| F20 | Exact-count golden tests (belt 144/152 tris) are brittle tripwires | Intentional: they catch extraction-math changes loudly; keep | No action |

### Ranked deferred backlog

1. **F10 pauldron/cape overlap** — build a numeric overlap probe
   (pauldron shell vs cape cloth signed-distance at the shoulder arc)
   before touching mountY again; visual-only tuning has stalled at P2.
2. **F11 posed-space shell-gap probe** — apply the FK/targets pose in
   the Node harness, measure shell↔body surface distance at thumb
   webbing + under raised arms; closes the last unprobed divergence class.
3. **F13 `pouchCount`** — segmented pouches seated on loft-band azimuth
   hits; small now that `loftBandGeometry` exists.
4. **F14 selector UI param exposure** — sliders/selects for the params
   above plus round-2's (pouchScale, earHeight, finSize, scallopDepth).
5. **F15 matcher intent-battery** — fixed intent list (helmet, wings,
   shield, hammer, tail…) asserting a plausible top hit or an explicit
   registered gap, so the next hero's loop-1 surprise becomes a test.
6. **F12 emblem decision** — try `pathSmooth: 1` on a future mark, or
   re-author the bat path with quadratic curves; do not re-enable 2-pass
   Chaikin on pointed marks without a close-up read.

### Research sources (fresh web research this pass)

- **Skin-weight-safe subdivision:** Anisimov, Deng & Hormann,
  "Subdividing Barycentric Coordinates" (CAGD 2016) —
  https://www.anisimov.work/assets/files/sbc-anisimov.pdf —
  *technique borrowed:* a linear subdivision rule applied uniformly to
  every vertex attribute keeps barycentric/affine data valid (weights
  are interpolated, never re-invented). Loop rules (edge vertex
  (3a+3b+opposites)/8) from Real-Time Rendering ch. 13.5 —
  https://graphics.cs.wisc.edu/Courses/559-f2010/pubs/pub_RTR-Subdivision.pdf —
  deliberately NOT used: Loop shrinks the surface; shells must stay on
  the measured offset surface, so interpolating midpoint subdivision
  with the same per-attribute blending was chosen. Barycentric skin
  transfer precedent: Unreal `FSkinWeightsProxy` (blend source-vertex
  weights by barycentric weights) —
  https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/GeometryCore/FDynamicMesh3 —
  *borrowed for loft-band weights via `SurfaceHit.skinBySourceBone`.*
- **Mesh-quality metrics:** Verdict library report —
  https://www.osti.gov/servlets/purl/901967 — *aspect ratio
  Lmax·perimeter/(4√3·A) (1 = equilateral, →∞ degenerate), edge ratio,
  min angle; acceptable ranges* (also CUBIT triangular metrics —
  https://cubit.sandia.gov/files/cubit/17.10/help_manual/WebHelp/mesh_generation/mesh_quality_assessment/triangular_metrics.htm).
  This replaced my first-cut edge-ratio-only spike metric after a
  synthetic sliver proved it blind (F9).
- **Parametric belt/loft garments:** "Parametric garment modeling from
  sections" (CAD/Graphics 2009) —
  https://doi.org/10.1109/cadcg.2009.5246843 — *body cross-section
  curves → garment sections with tolerance offset → lofted surface
  (angle-synchronous);* 3DBODY belt methodology (2024) —
  https://proc.3dbody.tech/papers/2024/2436sadretdinova.pdf — *belt
  pattern generated from waist + hip circumference section curves on a
  parametric body.* Borrowed as: per-azimuth surface casts at row
  heights = section curves; grid loft between them.
- **Emblem path smoothing:** Chaikin corner-cutting (Chaikin 1974;
  ¼/¾ cuts converging to a quadratic uniform B-spline) —
  https://flrd.github.io/ggpointless/reference/geom_chaikin.html —
  *borrowed with angle-graded cut fractions so pointed tips survive.*
  Visual verdict on Batman was negative at 2 passes (F12) — recorded
  honestly rather than shipped blind.
- **Agent-loop verification tooling:** deterministic headless render
  gates (two-capture stability, numeric checks before pixel diffs) —
  https://www.mapvisualregression.org/screenshot-capture-sync-comparison-logic/webgl-idle-render-detection/detecting-webgl-render-completion-in-headless-chromium
  and headless geometry-CI with JSON report + exit code (the battery
  pattern) — https://github.com/n3r/AgentCAD/blob/main/docs/geometry-ci.md —
  *borrowed as doctrine:* cheap numeric probes first (vitest), pixels
  second (battery/render); the MeyFoundry harness ready-signal already
  satisfies the determinism half, so no harness change was shipped.
