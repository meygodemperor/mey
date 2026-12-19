# Wonder Woman — Round #4 design ledger

Round #4 of the evolutionary rounds (real heroes). Target: **Wonder
Woman** — per /mey/.opencode/plan/meyfoundry/ROUND-HEROES.md queue.
FIRST FEMALE-BASE hero round (superhero-female; parity machinery proven
via god-empress/scratch-c2f but never round-scaled).

Reference: `reference.jpg` — full-body classic Wonder Woman cosplay with
sword (CC BY-SA 2.0, William Tung, WonderCon 2019). Inspiration: 4
licensed shots (see inspiration/manifest.json): primary, Free Comic Book
Day 2012 classic, C2E2 2014 build, Igromir 2016 layering study.

## Target checklist (from references + canonical Wonder Woman design)

- Golden TIARA band across the forehead with a red star centrepiece
  (new capability: headband/tiara family — head-conforming band shell;
  the star is a small decal, emblem pipeline exists).
- Long black hair — `hair-long` vendored asset is the matcher baseline;
  hair-mass system params may tune the hairline; NOT a new system.
- Red bustier/corset armor with the GOLD EAGLE bodice crest (gold chest
  emblem region over red — decal/channel-mask pipeline; eagle is a custom
  traced shape, private local design reference only).
- Blue star-spangled briefs/skirt region over the hips (star field =
  repeating emblem decal texture or vertex-color star pattern — new
  pattern-map capability candidate).
- Gold belt at the waist (existing belt system, gold palette role).
- Silver BRACERS on both forearms (forearm band shells — cuff/device
  machinery exists; symmetric both arms is a new variant check).
- Red boots (knee-high in classic reads — boots system, red palette).
- Optional props per reference: sword (prop-sword exists) held low;
  lasso (new prop candidate — coiled rope at hip; spiral loft, non-critical).
- Pose: planted heroic stance; UAL2 `ready-idle` / `victory-open` class
  baseline, targets to match the reference stance (sword low at side).
- Female superhero base. NO mask, NO cape in the classic look.

## Matcher-first direction (Subagent #1)

1. Per intent: hair (hair-long asset), belt (gold variant), boots (red
   variant), bracers (cuff shells retooled), bustier (suit shell + eagle
   decal), tiara (new headband family), star-field briefs (pattern map).
2. Generation gaps extend the SYSTEMS (tiara/headband garment family;
   star-field pattern channel on the hip shell; bracer pair symmetry
   check; lasso spiral prop). Probe-first + part-studio graduation for
   every new/tuned part (flat → ghost gates → worn).
3. Pose from presets/targets; no bones (contract-banned).

## Scoring

Weighted /100 per ROUNDS.md (silhouette 15, pose 15, costume 20, emblem
fidelity 15 — tiara star + eagle crest, colours/materials 10, belt/props
10, face/hair/boots 10, clean views 5). ≥98 needs zero P0/P1 on a fresh
battery-backed render. Female parity IS the round — the battery's parity
step and close-up gates carry it.

## Loop ledger (Subagent #1 appends per loop)

| Loop | Plan focus | Changes | Render | Score /100 | Open P0/P1 | System fix shipped |
|---|---|---|---|---|---|---|
| 0 | seed (main agent) | reference + inspiration + notes + v2 state seed | — | — | all above | round-4 hero folder (first female-base round) |
