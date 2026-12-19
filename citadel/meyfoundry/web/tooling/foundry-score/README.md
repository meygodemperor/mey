# foundry-score — objective pixel-match scorer (the OFFICIAL round score)

Owner law (scoring v3, ROUNDS.md): no builder self-scores, no VLM numbers.
Isolate the hero, align, pixel-match. This CLI produces the number.

```bash
npm run foundry:score -- --character superman \
  --render shots/superman/<iter>/front.png \
  [--reference characters/superman/reference.jpg] [--view front] \
  [--out shots/score/superman-front-official] [--ledger] [--note "..."]
node tooling/foundry-score/score.mjs --self-test
node tooling/foundry-score/score.mjs --loop-diff --character superman
```

## Pipeline

1. **Isolation.** Renders: colour-key the deterministic `/render`
   background (`#201232`). References: auto — uniform corners → key
   threshold; busy photos → two-seed watershed (border = background,
   torso-centreline seeds = hero, Dijkstra over colour-step edges,
   centreline seeds inside each hard colour island: hair/face/thighs/
   boots), largest-centre-component keep rule + hole fill. Confidence
   is printed and graded (`HIGH` keyed cutout → `LOW` con-floor photo).
   When confidence is LOW the scorecard says so — the fix is a better
   reference (plain background, front stance), not a faked metric.
2. **Alignment.** Mask bbox crop → equal height (512) → canvas placement
   by mask-centroid-x + bbox-bottom. Aligned pair + diff map are saved
   as sheets (`aligned-pair.png`, `diff-map.png`: green = both silhouettes,
   red = reference only, blue = render only).
3. **Metrics per aligned pair.** Silhouette IoU · masked MAE +
   colourSim (1 − MAE/255) · strict pixel-match (% of union pixels with
   RGB distance ≤48 — right shape AND right colour at the same pixel) ·
   SSIM (own implementation, 8×8 blocks, neutral-grey composite,
   Wang et al. constants) · palette Bhattacharyya coefficient
   (5-bit/channel histograms with 3×3×3 neighbour blur, so azure vs
   cyan still overlaps) · per-band breakdown (head / torso / hips-belt /
   legs).

## Composite formula (v1-pixel-product)

```
composite = round(100 · strict^0.5 · IoU^0.5 · colourSim^0.55 · palette^0.2 · ssim^0.2)
```

Multiplicative on purpose: shape AND colour must agree; an arithmetic
mean would let a good palette carry a wrong silhouette (the v1
rubric failure). Candidate mappings are printed in every scorecard
(`linear=`, `product3=`, `geomean4=`, `strictOnly=`) so the choice stays
auditable.

### Calibration table (owner verdicts are ground truth)

| hero | owner verdict | IoU | strict | colourSim | palette | SSIM | composite |
|---|---|---|---|---|---|---|---|
| superman (self-scored 93 by builder) | ~20 | 0.705 | 0.130 | 0.586 | 0.850 | 0.807 | **21** |
| batman ("way off but better") | ~30–40 | 0.664 | 0.339 | 0.848 | 0.728 | 0.738 | **38** |
| god-emperor (no owner anchor yet) | — | 0.497 | 0.187 | 0.714 | 0.897 | 0.536 | **22** |

Honesty note: n=2 owner anchors. Exponents are round numbers chosen so
both anchors land in band; treat ±5 as formula uncertainty until more
owner verdicts accumulate. Reference flaws are flagged, not hidden:
superman's reference is a 3/4-turned con-floor photo (LOW isolation,
stance mismatch measured); batman's cutout is cropped below the knees;
god-emperor's is an illustration with glow swords no toon render can
pixel-match.

## Loop movement (`--loop-diff`, loop law v2)

Per-step aligned pixel-diff between consecutive loop fronts:
`changed%` = union-silhouette pixels whose colour moved >48.
Measured on superman round4 (22 steps incl. round3 tail,
`shots/score/superman-loopdiff/`): median step moved **2.7%**; loops
07→11 all ≤2.1%. Every params-only step moved ≤2.1%; every genuine
part rebuild moved ≥3.9% (cape wrap 3.9%, shield+belt 4.9%, hair
system 17.2%). **Noise floor = 3.0%**: below it a loop is void under
loop law v2. The floor is printed in every scorecard.

## Implementation lesson (do not rediscover)

The watershed claim cost MUST be Float64. With Float32, a pushed step
of 2.8284271247 can be stored as 2.8284270763, and the pop-time check
`c > cost[p]` then rejects the pixel's own best entry — measured:
12k/75k pushed pixels poisoned, claim frontier stalls at the seeds
(86% unclaimed), isolation silently returns a torso sliver. Symptom
looks like an algorithm failure; it is a rounding bug. The self-test
(`--self-test`: identical = 100, different shape/colour < 10) guards
the pipeline end-to-end.

## Research verdicts baked in

- **LPIPS / DreamSim**: learned-embedding perceptual metrics (Python/
  torch). No trivially usable offline JS port exists; installing a
  torch stack to chase a second opinion contradicts the deterministic
  battery. **Skipped**, documented here. SSIM (own pure-JS) + strict
  pixel-match carry the number. Sources in
  `characters/superman/system-backlog.md`.
- **Judge self-preference**: documented across Panickssery et al.
  (NeurIPS 2024, arXiv:2404.13076), Wataoka et al., Zheng et al.
  (MT-Bench) — a judge that built the work inflates it. Hence the
  number here is computed, and VLM reads are annotation only.
- **Production recognizability**: the black-fill silhouette test
  (identity at recognition threshold, before detail) — our IoU +
  diff-map is its measured analogue.

## Outputs per run

`scorecard.md` / `scorecard.json` (composite + metrics + candidates +
formula + isolation confidence + bands + scorer notes), sheets:
`isolated-reference.png`, `isolated-render.png`, `aligned-pair.png`,
`diff-map.png`, `aligned-reference.png`, `aligned-render.png`.
`--ledger` appends the OFFICIAL SCORE section to
`characters/<slug>/notes.md`.
