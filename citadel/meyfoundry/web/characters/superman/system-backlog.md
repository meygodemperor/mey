# Superman system backlog (round-3 + restart round)

## Restart round shipped (all opt-in, defaults legacy; Batman +
GodEmperor sanity re-rendered unchanged at R12):

- **Built heroes editor presets** (`/api/characters` read-only index +
  `src/lib/built-heroes.ts` + MeyForgePanel section): any file-built
  hero loads into the editor in one click; scratch/smoke/posetest
  fixtures flagged, not listed (R1).
- **S-shield palette roles fixed** (`emblemShieldTexture`): red field /
  pale-yellow letter (round-3 had them inverted — the round scored the
  letterform, not the colour roles). Flat → ghost (roll −0.67°, lift
  ≤0.93mm) → worn evidence (R2).
- **Plain oval buckle** (`buckleSigil:"none"`, `buckleColor`,
  `buckleY` params on belt-classic) + probed medallion sizing (R2).
- **Smooth-suit bodysuit params** `panels: 0` (kills abs-groove
  piping), `normalScale` override (0.32 fabric grain → 0.1 spandex),
  `seams:"none"` unchanged default-off (R2).
- **Generated hair-mass system** (`hairMassGarmentSpec` + kind
  `hairmass` + recipe `hair-mass-slick`): scalp shell over an azimuth
  hairline curve in fractions of MEASURED head-top (per-base
  normalised), widow dip, brow guard, sideburn lock, crown lift,
  strand-groove vertex colours; post-extraction boundary smoothing in
  the component. Graduated isolated → ghost (probeSeating pen 0%,
  min +0.76mm) → worn (R3). Closes round-3 backlog #1.
- **Cape `shoulderWrap` param** (cloth.ts, default 0.16 legacy): the
  forward wrap is baked into the PINNED top rows, so colliders cannot
  fix corners starting inside the deltoid. probeOverlap grid: wrap
  0.16 → 18.9% pen; wrap 0.05 + mountZ−0.02 + topCurve 0.05 → 0.0%
  (shipped regression test) (R4). Closes round-3 backlog #2's probe.
- **Scoop neckline** (`necklineCover` in garment.ts): designed azimuth
  cut curve (front scoop / trap rise / back collar) replacing the
  skin-weight-accident boundary, with a radial fade (rad 0.15→0.21m)
  so the cut never bites holes in the deltoid tops (R5). Lesson
  recorded: raising the side curve point (R9 trial) makes the front
  scoop read as a skin tongue — reverted, don't re-raise blindly.
- **Surface-seated cape pins** (`seatTop`/`seatLift`, cloth.ts,
  default 0): pinned top rows projected onto the measured
  shoulder/trap surface (BVH closest point + normal lift) before rest
  lengths are taken. Top-row probe: float 41.2mm mean / 69.2mm centre
  → 11.6 / 3.0mm at pen 0.0% (R7). Any cape can now seat its top edge
  on the body instead of an authored plane.
- **`boundarySmooth` GarmentSpec option** (post-extraction weld-aware
  Laplacian over kept shells, default 0): rounds mask-cut boundary
  teeth at triangle scale. Probe: sub1 p90 3.47mm/max 10.97 → sub2+bs3
  p90 1.69/max 3.16 (shipped teeth regression test). Geometry cost
  note: bodysuit sub2 extraction is seconds per render session
  (cached per source geo thereafter) (R8).

## Round-3 shipped (all params default to legacy behaviour; Batman +
GodEmperor renders verified unchanged at loops 3 and 10):

- **Trunks/shorts layer** (`trunksGarmentSpec` in garment.ts + kind
  `shorts` + recipe `trunks-shorts`): body-derived hip shell worn
  over a bodysuit — waistband ring + thigh cuffs with shaped hem
  (front point drops lowest, inner thigh cuts highest). Probe
  verdict: subdivide 3 + NO rim shell (rim at 0.85× offset rode
  ~0.4mm over the bodysuit and rendered as hem fringe; sub3 halves
  hem stair-step, maxEdge 18.7→9.4mm).
- **Two-tone shield emblem** (`emblem-s-shield`, `emblemShieldTexture`
  in CharacterModel): pentagonal shield field + bold letterform +
  outline on canvas, following the emblem-bat pipeline. Palette
  roles: primary = ink, accent = field. Sans-black letterform +
  stroke fattening reads closest to the reference mark.
- **Rig-mesh brow tint** (`tintNamedMesh` in garment.ts + kind
  `brows` + recipe `brows-generated`): tints the base rig's own
  white "Eyebrows" mesh (both bases, 0–4.4mm proud — probed) to
  palette primary. Opt-in via face.brows; legacy heroes without
  the entry render byte-identical. Replaces a brow-band shell
  approach whose vert coverage capped ~55–60% (loops 3–5, redesign
  trigger fired honestly).
- **Boot spec extracted pure** (`bootGarmentSpec`) + params
  `smoothing` / `lift` / `rim` / `subdivide` / `topPoint`
  (scalloped shaft top). Signed-clearance probe (referenced verts
  only — unreferenced zero-normal verts poisoned v1): legacy
  smoothing-3 boots sat −3.51mm under the bodysuit (22/57 front-shin
  verts poking); smoothing 1 + lift 2mm = +1.84mm / 0 below.
- **Bodysuit params** `knees: 0`, `seams: "torso"|"none"` (smooth
  spandex suits; torso-mode side seams also end above the belt).
- **Cape params** `cornerDrop` (hem corner points) and `topCurve`
  (shoulder-curved top edge replacing the flat pin bar).
- **Belt `buckleScale`** param (all buckle branches).
- **Grip `curl`** 0..1 on pose grips (relaxed empty hands; default
  1 = fist wrap, god-emperor/batman unchanged). Golden test:
  superman targets solve ≤1° and curl<1 measurably relaxes
  fingertips off the grip axis.
- **Forecurl** (`hair-forecurl`, profile-sweep spit curl at the
  probed hairline): shipped as a recipe but NOT worn by Superman —
  two placement iterations read as a forehead dash at close-up
  (P3 garnish, brief allows); retained for future tuning.
- Selector UI: brows picker now includes kind `brows`; marks
  picker includes kind `forecurl`. Costumer playbook gained the
  round-3 param list.

Deferred / open (ranked; restart-round closures removed):

1. **Face expression ceiling** — base rig face is neutral; the
   reference smiles. No morph targets in the vendored bases, so
   this caps face likeness for every hero (~−2 vs 98) until
   expression-capable bases exist.
2. **Base-rig proportions** — long neck / sloped traps / leg length
   vs the reference cosplayer; a dressed suit can cover traps (R9
   showed the neckline-raising route regresses the scoop) but
   cannot shorten the neck. Rig-limited (~−1.5).
3. **Sideburn shaping** — the hair-mass sideburn lock (az62 descent)
   still reads as a rectangular block in front of the ear at
   head close-up; reference is a tapered lock. Needs azimuth-width
   + taper params in `hairlineFrac` (currently height-only).
4. **Forecurl shape** — needs a frontal-plane hook curve read at
   head close-up from the canonical camera; two attempts read as
   a dash. Recipe + component retained, params `size` only.
   Also open: front hairline wave (reference sweeps; ours is a
   straight curve with centre dip only).
5. **Boot cuff** — reference boots have a folded-over top cuff;
   ours is a smooth shaft with a front point. The boot `rim` shell
   exists but teeth-ed at shaft top in round-3 loops 3–5; retry
   behind `boundarySmooth` for the rim cut.
6. **Cape front clasp triangles** — reference cape clasps over the
   front shoulders (red visible front-on at the neck sides); ours
   shows red only at the deltoid tops. `seatTop` corners land on
   the measured deltoid, so a forward-wrap variant could project
   corners further forward — probe pen% before any worn trial.
7. **Selector param sliders** (batman F14, still open): new params
   (bandMode, subdivide, topPoint, curl, cornerDrop, topCurve,
   buckleScale, knees/seams, shoulderWrap, seatTop, boundarySmooth,
   neckline…) are state-authorable only; the MeyForgePanel exposes
   recipe choice + palette, not params.
8. **Subdivision extraction cost** — trunks sub3 and now bodysuit
   sub2 take seconds per render session (cached per source geo
   thereafter; battery renders fine). If a future hero stacks
   several sub2/3 shells, consider a shared subdivided-source
   cache across pieces (WeakMap already per-geometry).
9. **`zz-restart-probe.test.ts` temporary harness** still runs in
   the battery (120 tests include its probe grids). Fold the
   load-bearing grids into shipped tests or delete after the
   round closes; superman.test comments cite its R4/R5 numbers.
10. **Batman F10 cape/shoulder patches** (pre-existing, confirmed
    unchanged at R12 sanity): the probe + `seatTop` fixes now
    exist — batman just needs its own probe-first pass to adopt
    `shoulderWrap`/`seatTop` params.

Research sources: none online this round — methods are in-repo
(round-2 backlog F1–F20 toolbox: probe-first, weighted
subdivision, loft bands, part-studio graduation) extended by
fresh numeric probes against the vendored bases (head azimuth
bins, neckline boundary heights + weld-aware teeth waviness,
cape top-row float distances, medallion dimensions, probeOverlap
variant grids). Per protocol, Subagent #2 runs the mandatory
fresh web research pass on top of this backlog.

## Independent scorer round (Subagent #2, 2026-12-14/15) — shipped

- **`tooling/foundry-score/` pixel-match CLI** (`npm run foundry:score`;
  README there is normative): key/watershed isolation → bbox+centroid
  alignment → IoU / masked-MAE / strict-match / SSIM / palette +
  per-band breakdown → calibrated composite. Official scores recorded:
  superman **21** (owner ~20), batman **38** (owner ~30–40),
  god-emperor **22** (no anchor yet). Formula exponents are round
  numbers fit to n=2 owner anchors (±5 uncertainty, stated in README).
- **`--loop-diff` movement mode**: superman round4 median step moved
  2.7% of pixels; loops 07–11 all ≤2.1%. **Noise floor measured at
  3.0%** (params-only steps ≤2.1%, genuine rebuilds ≥3.9%), printed in
  every scorecard and cited in ROUNDS.md loop law v2.
- **Boot `boundarySmooth`** wired end-to-end (`BootParams` →
  `bootGarmentSpec` → `ProceduralBoot` param), default 0 legacy; worn
  by superman (smoother shaft tops). Closes the mechanism half of
  deferred #5 (cuff still open).
- **State A/Bs measured by the scorer**: stance narrow KEPT (legs IoU
  47→52%), trunks deeper KEPT (composite 20→21), front-neckline raise
  REVERTED (zero effect — trap azimuths govern the skin triangle).

## Mandatory research (Subagent #2 pass, 2026-12-14) — sources + techniques borrowed

- **Judge self-preference bias** — Panickssery, Bowman & Feng,
  "LLM Evaluators Recognize and Favor Their Own Generations"
  (NeurIPS 2024; https://arxiv.org/abs/2404.13076): evaluators with
  self-recognition systematically over-score own-family outputs;
  Wataoka et al. (perplexity/familiarity mechanism, via
  https://www.researchgate.net/publication/385353198_Self-Preference_Bias_in_LLM-as-a-Judge);
  Zheng et al. MT-Bench position/verbosity biases. **Borrowed:** the
  number is computed by a tool a fresh session runs; the builder's own
  reads are annotation only, never the score (ROUNDS.md law v3 §4).
- **Perceptual metrics** — DreamSim (Fu et al., NeurIPS 2023,
  https://arxiv.org/abs/2306.09344): LPIPS/DreamSim are learned
  embeddings focused on mid-level layout/pose; ID-Sim (CVPR 2026 note,
  https://en.papernotes.org/CVPR2026/model_compression/id-sim_an_identity-focused_similarity_metric)
  shows general perceptual metrics get distracted by context/lighting
  vs identity. **Verdict:** no trivially usable offline JS port of
  LPIPS/DreamSim exists (Python/torch stacks); skipped deliberately.
  Borrowed instead: SSIM's windowed luminance/contrast/structure
  decomposition (Wang et al.) implemented pure-JS, plus strict
  pixel-match as the shape∧colour fusion.
- **Production recognizability** — silhouette/black-fill test at
  recognition threshold (https://sandboxr.com/character-silhouettes-that-work-visual-readability-in-game-design;
  https://nastyrodent.com/stylized-3d-characters-art-direction-principles):
  identity must read from shape alone before detail. **Borrowed:** IoU
  + diff-map as the measured black-fill test; silhouette is gated
  first in loop planning (worst-region-first).

## Deferred (ranked by pixel diagnosis, 2026-12-15)

1. **Reference quality** — superman's con-floor 3/4 photo caps honest
   scoring (isolation LOW, stance mismatch). A plain-background
   front-stance reference would move the composite more than any
   garment fix. Owner/main-agent task, not code.
2. **Legs band (strict ~8%)** — stance/proportions: feet/legs
   placement vs a frontal reference needs a front-stance target
   (ankle targets + pelvis yaw), then boot shaft shape (sock profile).
   Attack only with (1) in hand, or the metric chases a 3/4 pose.
3. **Neck/trap skin triangle (torso strict ~15%)** — rig proportions:
   neck length + trap slope. Suit-side attack = trap-azimuth neckline
   coverage proven by scorer A/B (front raise measured zero; side
   raise regressed visually in R9 — needs a designed curve method,
   not a bigger number). Rig-side = proportion retarget (backlog #2).
4. **Shield letterform** — canvas S is a blobby sans vs the reference's
   angular classic S. Flat-first redraw (part-studio), scorer-verified.
5. **Boot cuff** (#5 above) — now retryable behind `boundarySmooth`.
6. **Batman F10 cape patches** (#10) — unchanged; batman composite 38
   with its own worst-band table in `shots/score/batman-front-official/`.
