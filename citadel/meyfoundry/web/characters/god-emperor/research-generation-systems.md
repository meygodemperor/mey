# Generation systems + loops researched from code-only world projects (2026-12-14)

Sources investigated online by main agent for MeyFoundry Round #1 redesign:
- Athenaion (Claude Opus 5.5, three.js, zero assets): README + docs/PROMPT.md —
  https://github.com/Leonxlnx/athenaion
- LAAS (Claude Fable 5, WebGPU/three.js): README + STATUS.md (rehydration
  protocol, gated phases, DELTA loop, pixel probes) —
  https://github.com/lowthergv/fable-world-game-demo
- Mirage engine (code-only world engine for agents): brief → plan → parallel
  modules → playtest → ship; per-module notes/scenarios, contact sheets —
  https://github.com/paraldaMeta/mirage-engine
- three.js procedural-modeling references: Lathe/Tube/Loft/Extrude/Shape/Decal
  selection by topology; SDF + surface extraction (marching cubes / surface
  nets / dual contouring) for sculpted blends.

## The loop they use (adopted for MeyFoundry)

1. **Brief / art bible** — references, quality bar, banned outcomes
   ("nothing copy-pasted", "no fog as cover"). Ours: reference decomposition
   + part-generation standard (no naked primitives) in ROUNDS.md.
2. **Shared plan** — every position comes from one measured plan; modules
   never measure each other ad hoc (Mirage). Ours: rest-skeleton measurement
   plan (bone positions, head/shoulder scales, limb section radii) produced
   once (debugPose), all part modules consume it.
3. **Parallel part modules** — one worker/system per module, each owns its
   file, notes section, and self-test (Mirage playtest scenarios; LAAS
   per-phase gates). Ours: one generation module per part family (beard,
   cape, belt, device, pads/seams, props/grip, pose), each with a close-up
   render self-test before integration.
4. **Compare + DELTA** — side-by-side render vs reference, list top diffs,
   fix the biggest, repeat (Athenaion shots; LAAS compare.ts + DELTA.md
   macro/meso/micro audit, top-3 deltas fixed per phase).
5. **Numeric probes, not vibes** — LAAS pixel sampling, frame-aligned
   determinism (fixed seed), regression probes per bug, ABAB measurements.
   Ours: debugPose residuals (joint-target error), mouth-visibility and
   grip-wrap geometric tests, deterministic renders.
6. **STATUS discipline** — a source-of-truth status file with rehydration
   protocol + "Next actions (always current)" (LAAS STATUS.md). Ours:
   characters/<hero>/notes.md ledger + system-backlog.md; keep both current
   every loop.
7. **Gates before assembly** — a phase closes only when its battery passes;
   deviations logged, never silent. Ours: part-family gate (close-up clean,
   no naked primitives, skinning follows pose, female parity) before the
   part joins the full hero.

## Generation systems to implement (mapped to costume parts)

- **Body-derived shells** (heightfield analogue): extract base-mesh faces by
  dominant bone/region, offset along normals, smooth → bodysuit panels,
  knee pads, belt band, forearm device, shoulder plates. Sparse extraction
  near the surface only; weld shared vertices.
- **Lofted profile sweeps**: three.js LoftGeometry/Lathe/Tube with cross
  sections MEASURED from the body at stations along each bone (elliptical
  limb sections) → sleeves, gauntlets, pouches, grips, mustache, seam tubes.
  Radius profiles taper; no constant-radius cylinders.
- **SDF sculpting + surface extraction**: define beard/pads/pouches/clasps
  as smooth-min unions/subtractions of ellipsoids/capsules/rounded boxes
  (e.g. beard = jaw ellipsoid ∪ chin ∪ sideburns − mouth ellipsoid), mesh
  with surface nets (smooth) at local bounds, normals from SDF gradient,
  then SKIN-WEIGHT TRANSFER from nearest body vertices so generated parts
  follow pose. This kills blob seams and floating parts structurally.
- **Cloth grids**: cape from a shoulder anchor curve with baked drape
  (verlet-lite or authored fold field), domain-warped fold waves,
  scalloped/pointed hem function, edge thickness/rim → no flat sheets.
- **Surface seams/panels**: project authored seam curves onto the body
  surface (nearest-point on measured sections) and tube along them, or draw
  panel lines into a UV-space canvas texture — never free-floating rings.
- **Pose generation**: joint-target authoring (wrist/ankle/head targets vs
  landmarks) → two-bone IK + spine/foot orientation → bone rotations,
  verified by debugPose residuals in-bed/browser parity. Grip library:
  fingers solved around the actual prop handle axis.
- **Hair**: beard = SDF/shell head-conforming mass with mouth cutout +
  separate tapered mustache/sideburns + strand grooves (displaced curves
  or UV strand texture). Mouth/nose/chin silhouette judged in close-up.

## Implementation order for Subagent #1 (Round #1 redesign)

1. Measurement plan + close-up render angles (head/torso/hand) + compare
   contact-sheet tooling.
2. Toolkit: shell extraction, loft sections, SDF surface-nets + skin
   transfer, cloth cape, surface seams, IK pose + grip solvers.
3. Prototype one part per family; close-up gate vs reference crops;
   grep-audit: no naked Sphere/Box/Cylinder geometry in hero-facing
   generators (construction-only use inside SDF/sculpt helpers allowed).
4. Reassemble GodEmperor; resume scoring loops with part-quality gate;
   female-parity + legacy-hero (eyestar/smoke-hero) battery each round.
5. Record techniques + sources in system-backlog.md (Subagent #2 still
   owes its own fresh online research pass per round).
