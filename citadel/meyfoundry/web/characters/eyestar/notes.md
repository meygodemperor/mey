# Eyestar — MeyFoundry design ledger

Reference: bald bearded hero, white full-body suit, deep red cape w/ round shoulder clasps,
red star-with-eye chest emblem, black utility belt w/ red star-eye buckle + pouches, bare feet.
Judge COSTUME not pose (render = static T-pose). Weapons/energy blades, beard, forehead emblem
not in registry — missing pieces noted, not chased.

## Missing / wanted-but-not-in-registry
- Energy sword/blade (red blade raised, black blade low) — no weapon slot/piece in pieces.ts
- Beard — no beard piece; bald head comes from base (no mask/hood worn = correct)
- Forehead red star-eye emblem — emblem slot is chest-only; no forehead piece
- Star-with-eye chest emblem interior eye — registry has emblem-star and emblem-eye separately,
  single emblem slot only; closest = emblem-star in red
- Belt pouches + red star-eye buckle — belt-classic/hex only, no pouches/star buckle procedural
- Round shoulder clasps on cape — cape-classic/cape-long procedural, no clasp param
- White bodysuit — NO white bodysuit in registry. Options: bare base (skin-tone, shows muscle),
  suit-peasant-male tinted white, suit-ranger-male tinted white (includes boots in feet file!
  ranger feet = boots, fights bare-feet target; peasant feet file likely bare-ish).
  Render-test all three, keep closest-reading white suit + document trade-off.

## Ledger
- Best-so-far: starter state.json (cape-classic #c1121f/#7a0c14, belt-classic #1a1a1a/#c1121f,
  emblem-star primary #ffffff secondary #c1121f). Not yet rendered.
- C1 bare base (starter): MATCH ~2. Good: bald head, bare feet, red star emblem centre-chest
  (emblem uses SECONDARY=#c1121f for star fill), black belt + red rect buckle. Bad P1: skin+black
  shorts vs white full-body suit; cape-classic narrow, ends mid-thigh in front view vs reference
  cape flaring wide both sides to calf.
- C2 suit-peasant-male #fff/#e8e8e8/#f5f5f5: WORSE. Front frame blank (flake), 3/4 view: torn
  short sleeves, skin chest/abs exposed, dark ragged trousers, brown boots (peasant feet file
  includes boots!). Multiply-tint cannot whiten dark/brown parts. REJECT.
- C3 suit-ranger-male white tint: WORSE STILL. Green tunic fragments, skin torso/thighs exposed,
  own brown belts (double-belt clash), huge brown boots. REJECT.
- TRADE-OFF DECISION: no white bodysuit in registry; both GLB suits are partial-coverage with
  saturated original textures that multiply-tint (primary) cannot turn white, and both force
  boots, breaking bare-feet. BARE BASE kept as best approximation: light-tan muscular torso
  echoes the suit's sculpted-abs silhouette, bare feet correct, nothing contradicts cape/belt/
  emblem. Skin tone + black base shorts remain the known P1 gap — unfixable with registry.
- C4 (revert suit + cape test): no suit slot; cape-classic -> cape-long (len 1.45, bottom .78)
  to match reference cape flaring to calf both sides. WIN: front view red panels flank legs to
  calf; back view cape to ankles (dramatic, matches reference grandeur). Bare torso w/ emblem
  + black belt/red buckle unchanged. KEEP cape-long.
- C5 cape colours #c1121f/#7a0c14 -> #9d0b18/#5c060e: WIN deeper crimson, closer to reference
  folds; emblem star stays #c1121f vivid and pops. KEEP.
- C6 belt-classic -> belt-hex: SMALLER red hex buckle, wider band (0.085). Reference buckle is a
  large centre medallion; hex shrinks it. REJECT, revert belt-classic.
- C7 (=C5 state, belt reverted) + C8 (identical re-render): two dark discs (secondary cape
  colour) appear on upper chest/shoulders, floating slightly in side view. IDENTICAL in C7/C8
  but ABSENT in C4-C6 with same cape/colour state => cape renderer changed mid-session by
  concurrent src/ work (C7 back frame caught a transient build-error overlay in
  src/lib/character-store.ts, since cleared). Discs plausibly the new round cape clasps:
  reference DOES show round black shoulder clasps, but here they land on bare pecs (no suit/
  shoulder strap to sit on). NOT chased: renderer is a moving target, cap reached; flag for
  owner. If clasps persist, consider secondary -> near-black so they read as reference clasps.
- FINAL STATE (best-so-far, confirmed C8): baseId superhero-male (bald, bare feet, no mask/
  gloves/boots slots), NO suit slot (see trade-off above), cape-long #9d0b18/#5c060e/#ffffff,
  belt-classic #1a1a1a/#c1121f/#ffffff, emblem-star #ffffff/#c1121f/#ffffff (star fill =
  secondary). Seed 66 unchanged.
- FINAL DIFFS vs reference: (1) P1 SUIT skin-tan + black base shorts vs white full-body suit —
  registry gap, both GLB suits render-tested (C2/C3) and worse; bare base is closest read.
  (2) P2 cape texture flat vs reference flowing folds; clasps land on pecs (see C7/C8 note).
  (3) P2 belt: rect red buckle, no pouches/star buckle (no such piece). (4) P3 emblem: 5-point
  plain star vs 6-point star-with-eye. Beard/weapons/forehead emblem: missing pieces, excluded
  per brief. All achievable registry slots are at their best-tested settings.
