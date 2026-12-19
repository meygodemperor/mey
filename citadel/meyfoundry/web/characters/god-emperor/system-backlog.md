# GodEmperor Round #1 — system backlog

## Redesign research (R1, recorded per pivot step 5)

- **Garment-by-skin shells** — ThreeMojo Garments wiki + garment.rs
  (https://docs.rs/symbios-avatar/latest/src/symbios_avatar/dress/garment.rs.html):
  garment = skin verts pushed along normals, inherits skin weights
  exactly (deforms for free, cannot intersect body, fits any body);
  cover values ramp smoothly so cuts run as iso-curves not triangle
  edges; rims give hems thickness. → Borrowed: `extractShellGeometries`
  (cover ramp + offset + Laplacian drape smoothing) in CharacterModel.
- **Body-as-shell Voronoi plates** (https://turboflip.de/the-body-as-a-shell.md):
  per-bone region split of the body surface, plates offset along
  normals. → Borrowed: dominant-bone region selection for shells/seams.
- **Armour shell shrink-wrap** (Claude Opus demo analysis, 24vids):
  sample body verts in region, offset along smoothed normal by
  per-piece thickness, close with rim; no z-fight/poke-through.
  → Borrowed: per-piece offsetDist + smoothing before offset.
- **Cloak cloth grids** — ThreeMojo Cloak wiki: top row pinned along
  shoulder-to-shoulder arc (centre at neck base), folds deepen toward
  hem (none at top → full depth at hem), ≥6 columns per fold, lining
  sheet 3mm inside. → Borrowed for R3 cape: shoulder anchor curve +
  fold amplitude ∝ v^1.5 + hem rim.
- **Analytic two-bone IK** (nirholas/three.ws procedural-animation;
  tosijs-3d; MasterAllArts S3-04): law-of-cosines elbow, shortest-arc
  bone rotations, pole vector resolves bend plane, softness 0.98 caps
  extension. → Borrowed for R3 `pose-solve.ts` + state `pose.ik`.
- **Palm-frame finger solving** (avivashishta Spider-Man R3F): express
  finger aims in palm frame, push through wrist posed orientation —
  frame-independent, shape-sensitive; test by rotating input frame.
  → Borrowed for R3 grip library (curl about hilt axis in hand frame).
- **Offset mesh along normals** (threejs-offset, SO 43229743):
  averaged vertex normals × step. → Borrowed: normal-offset shelling.

Every loop's sweep findings: shipped (with loop) or deferred (with reason).
Amendment acknowledged (loop 1): loops ship whole-system capabilities when
evidence shows they are highest-leverage, not only bugfixes.

## Shipped

| Loop | Finding | Shipped |
|---|---|---|
| 1 | Pose solver absolute-world reset cancelled parent rotation for unposed children (browser ~half angle, forearm frozen at rest). Root cause of "browser vs Node" discrepancy. | FK solver: posedW = posedParent · inv(restParent) · R · restW, recursive parents-first over union of all skeleton bones. `poses.ts` documents semantics + Node handedness. |
| 1 | No pose diagnostics — handedness/grip guessed from screenshots. | `?debugPose=1` dumps rest/posed world pos+quat to `window.__foundryPoseDebug`; render CLI `--debugPose` saves `pose-debug.json` per iter. Prop mount rotations now solved from hand quats. |
| 1 | Prop handedness crossed (energy→hand_l) + props detached/floating. | Generalized grip framework: slot prop→hand_r, propLeft→hand_l; per-piece `mountRx/Ry/Rz` params in pieces.ts; energy blade ends horizontal, sword diagonal up-right (verified renders). |
| 1 | `mask` slot conflict beard vs forehead sigil. | Slot model split: new `beard` + `headMark` slots (mask kept for hoods). Legacy states filing beard under mask still render (kind dispatch). Selector UI labels updated. |
| 1 | `emblem-sun` generic sunburst, not kit geometry; no buckle/forehead placements. | Sigil system: `sigilTexture(spec,…)` draws `@meymatrix/ui/emblems` EMBLEMS surround + shared EYE_D + pupil in tight-viewBox space (aspect-correct planes), any element. Placements: chest (emblem), forehead (headMark), buckle (new `belt-sigil` piece). |
| 1 | Bodysuit world-clip planes cut raised sleeve >y1.6 + speckled z-fight shell. | Bone-weighted bodysuit: triangles filtered by skin-weight bone groups (head/hands incl. index/middle/ring/pinky/thumb/ball/leaf excluded — Quaternius finger names discovered via debug dump), bind-space normal inflation. Pose-proof coverage. |
| 1 | No knee pads / suit detail over clone. | Knee pads bone-mounted at calf origins (rest positions from restInv), secondary colour. |
| 1 | Flat trapezoid cape; clasps floating on pecs. | Parametric cape: flarePow, scallops, foldDepth, corner points, shoulder wrap; clasps = red shoulder pad + black disc at shoulder top. Params on pieces (cape-long widened 1.45). |
| 1 | Beard sphere muzzle over mouth. | Beard repositioned to jaw below mouth line (mouth/nose visible in renders). |
| 1 | Belt buckle plain rect; pouch flap used buckle colour (red). | `belt-sigil` medallion buckle; pouch flap fixed dark grey. |
| 1 | Costumer playbook listed 7 slots, missing new pieces/slots. | Playbook updated (beard/headMark/prop/sigil pieces, debugPose). |

## Deferred (ranked)

| # | Finding | Why deferred / trigger |
|---|---|---|
| D1 | No seam/abs paneling system on bodysuit (P1 costume). | **SHIPPED loop 2:** bone-measured seam rings (8 limb segments), torso side-seam tubes, abs line set in BodysuitPiece via `seamRings()`. |
| D2 | Beard still reads as chin bib; no mustache/jaw-wrap variants (face system). | **Loop 2 two-part shipped; loop 5 v3 cheek-wrap kept; loop 8 jaw-band tube FAILED** (constant-radius tube → goatee, reverted same loop). Remaining P2: needs custom tapered/lofted beard geometry (next system build). |
| D13 | Raised abs pads + cape vertex-shading + blue eye discs. | **SHIPPED loop 7.** Female eye discs sit ~8mm low (loop-9 parity read) — P3, tune offset when next touching face system. |
| D14 | Contact-sheet harness. | **SHIPPED loop 4** (`--contactSheet`). |
| D15 | Raised-hand fist grip. | **SHIPPED loop 8** (strong Ry curl; Rz claw + Ry-weak + thumb-only all tested and documented loop 3/6). |
| D3 | Energy blade flat red bar; no white-hot core/glow gradient. | **SHIPPED loop 2:** pale core + red mid + glow layers. |
| D4 | Cape profile straight sheet from side; hem reaches shins vs knee-height wings; fold shading flat. | **Loop 2–5 partials shipped** (length 1.1, width 1.62, back-curve 0.32, scallops 0.095, fold vertex-shading loop 7). Wing tips now knee-height ✓. Remaining P2: deep flowing folds need stronger displacement profile / authored cloth panels (next build). |
| D16 | Bodysuit torso sculpt (displace verts in abs region along normals by mask). | Deferred — abs pads (loop 7) approximate; displacement risks suit/skin intersection at seams. Candidate next-round system. |
| D17 | State validation/migration for legacy slot filings (mask-beard etc.). | Still deferred (D8): kind-dispatch compat works; add normalizer when next slot change lands. |
| D5 | Cuff perch offset from wrist axis; sword guard chunky white box. | **SHIPPED loop 2:** cuff forearm-bone-mounted (wraps wrist in all views); guard slimmed + polished edge strip. |
| D6 | No contact-sheet/side-by-side tooling; each loop = 4 image reads. | Harness candidate: CLI `--contactSheet` (playwright grid page screenshot) — Subagent #2 territory, note for round review. |
| D7 | Dead `src/lib/emblem-data.json` (earth spec snapshot, unreferenced). | Leave (never-rename rule conservative); delete only with owner OK. |
| D8 | No state validation/migration (unknown pieceIds silently dropped; legacy mask-beard works by accident of kind dispatch). | Add normalizer in render route/api when next slot change lands. |
| D9 | Female-base parity untested for new pieces (bodysuit filter, sigil mounts, cape). | **Loop 2 test FAILED; loop 3 FIXED:** anthropometric anchors shipped loop 3 (restBonePos/headScale); female re-render loop 3 shows beard/mustache/forehead/clasps/cuff/belt/device all landing correctly, blade horizontal. Seam rings p40-measured. Re-verify final in loop 4. |
| D12 | Mount constants hardcoded to male rest skeleton (beard py1.6, forehead py1.775, chest pz0.195, device px0.63, belt radii, kit px±0.82). Any different-proportion hero breaks them. | **SHIPPED loop 3:** all mounts derive from restInv bone positions (cape, clasps via upperarm rests, belt/abs via pelvis rest, torso seams via spine_02 rest, emblems via Head/spine_03 rests + head/shoulder scales, beard via Head rest, device via forearm lerp, prop grip via hand+forearm rests, cuff via forearm lerp). |
| D10 | Pose preset `hero-raise` now correct-handed but posetest/posetest2 characters stale. | Cosmetic; leave as regression fixtures. |
| D11 | Hand grip: open-palm base hands vs fist grip. Finger curl via finger-bone pose entries possible (names now known). | **Loop 3 tested:** _l (sword) Rz− curl works (tips wrap under hilt); _r raised-hand curls (Rz claw, Ry splay) both read worse than open palm behind horizontal hilt → reverted _r. Fist-grip for raised hand remains open (would need curl around hilt axis X in posed frame = Ry in rest frame per analysis, but render showed splay — deprioritize, P3). |
