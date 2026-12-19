# Vendored packs — provenance, hashes, license evidence (Phase C.2)

All content Quaternius, **CC0 1.0 Universal** (public domain dedication,
https://creativecommons.org/publicdomain/zero/1.0/). Each pack zip ships
its own `License_Standard.txt` stating CC0; copies were kept during
vendoring for evidence.

## Universal Base Characters [Standard] — PIN-VERIFIED ✓

- Source (pinned mirror): `WaviestSun/atelier-packs` GitHub release
  `packs-2`, asset `Universal-Base-Characters-Standard.zip`
  (https://github.com/WaviestSun/atelier-packs/releases/download/packs-2/Universal-Base-Characters-Standard.zip)
- Size: 128,968,391 bytes ✓ matches pin
- SHA-256: `fdbf1804c90dfc1ea03e992bff7da2dfd1a79318e13270a660180f9308455f40` ✓ matches pin (verified with `sha256sum` on download)
- Upstream: https://quaternius.com/packs/universalbasecharacters.html /
  https://quaternius.itch.io/universal-base-characters
- License evidence: `License_Standard.txt` inside the zip (CC0 1.0,
  "Models by @Quaternius").

**Contents of the pinned free Standard zip (verified by listing):**
Superhero Male/Female FullBody glTF (already vendored as base bodies),
and 8 hairstyles in two variants (`Origin at 0`, `Rigged to Head Bone`):
Eyebrows_Female, Eyebrows_Regular, Hair_Beard, Hair_Buns, Hair_Buzzed,
Hair_BuzzedFemale, Hair_Long, Hair_SimpleParted. **There are no
Regular/Teen bodies in the pinned zip** — the license text states the
free Standard version "only contains a portion of the models"; the
6-body/20-hairstyle full kit is the paid Source version. Regular/Teen
registration is therefore impossible from the pin (deviation recorded
in the Phase C report); `BASES` is unchanged.

Vendored from this zip (Rigged-to-Head-Bone glTF exports, converted):
`hair/hair-beard.glb`, `hair/hair-buns.glb`, `hair/hair-buzzed.glb`,
`hair/hair-buzzed-female.glb`, `hair/hair-long.glb`,
`hair/hair-simple-parted.glb`, `hair/eyebrows-female.glb`,
`hair/eyebrows-regular.glb`.

## Modular Character Outfits — Fantasy [Standard] — PIN ZIP NOT RETRIEVED ⚠

- Pin: SHA-256 `c3468b18871cc8c8f05ab14df7712baf22cb9f389cbd870babf130e595187f70`,
  294,347,394 bytes (coordinator-verified 2026-12-14).
- Retrieval attempts (2026-12-14): (1) direct file-host mirror
  `casamentoamandaefelipe.com/charif/Modular Character Outfits - Fantasy[Standard].zip`
  (281 MiB listing, matching pin size) — TCP connection timeouts from
  this network via curl (3 methods) and the webfetch tool; host
  unreachable. (2) itch.io checkout (`quaternius.itch.io/.../purchase`)
  — JS-gated form; POST with extracted CSRF token returned an error
  payload, no download issued. Named GitHub mirrors
  (`Mesh2Motion/mesh2motion-assets`, `agentkaerf/FreeModels`) carry
  only a loose extracted subset (Peasant + Ranger outfits, 20 modular
  parts), no zip. **The pin hash could not be verified against a
  downloaded zip; no SHA claim is made for this pack.**
- Interim vendoring (same pack generation, CC0): the 20 loose Modular
  Parts from `Mesh2Motion/mesh2motion-assets`
  (`CC0-packs/Quaternius/Modular Character Outfits - Fantasy[Standard]/Exports/glTF (Godot-Unreal)/Modular Parts/`,
  raw file URLs). 18 of 20 parts are already vendored as
  `pieces/{male,female}_{ranger,peasant}_*.glb` (converted earlier from
  the `daniel-diekert/windgeschworen` mirror — identical source files;
  e.g. `Female_Ranger_Body.bin` is 421,432 bytes in both mirrors).
  Newly converted here: `pieces/female_ranger_acc_pauldrons.glb`,
  `pieces/male_ranger_acc_pauldron.glb`.
- Upstream: https://quaternius.com/packs/modularcharacteroutfitsfantasy.html /
  https://quaternius.itch.io/modular-character-outfits-fantasy (CC0).
- Remaining ~42 parts (10 outfits: Barbarian, Cleric, Druid, Knight,
  Necromancer, Noble, Rogue, Sorcerer, Warrior, Wizard…) await a
  reachable pin-exact zip; catalog entries are structured to absorb
  them without code changes.

## Conversion flow (both packs)

External glTF + `.bin` + PNG textures → single GLB, baseColor-only,
textures resized ≤1024px JPEG (quality 82), normal/ORM maps dropped,
geometry/skin/rig unchanged — same flow as the existing superhero
bodies in `LICENSES.md`. Tooling: `@gltf-transform/core` NodeIO +
`prune` + `sharp` (devDependencies), script kept out of the repo
(`/tmp/opencode/convert-gltf.mjs` during vendoring). Raw zips are
never committed; they live in `/tmp/opencode` only.

## Phase C2 completion — FreeModels queue (2026-12-14, resume session)

- Source: `agentkaerf/FreeModels` checkout at `/tmp/opencode/vendor-queue/FreeModels`,
  git HEAD `db3df04d1e4714298a09510b26fb6de6645138a2` ("Add all Quaternius
  model packs in glTF format"), 290 `.gltf`/`.glb` files, seven packs.
- CC0 evidence: repo `README.md` states all models are CC0 1.0 Universal.
  Per-pack license files present and CC0: Modular Outfits
  `License_Standard.txt`, Ultimate Men `License.txt`, Zombie
  `License.txt` (file header mislabels itself "Ultimate Platformer
  Pack" — license text is CC0 1.0), UAL2 `License.txt`. Ultimate Women
  ships the same CC0 text pattern via the repo README (no separate
  header file was relied on). Pirate Kit and Cube World pack dirs
  contain **no** `License.txt`; CC0 evidence for those two is the repo
  README statement plus the upstream Quaternius pack pages
  (https://quaternius.com). No pack was treated as CC0 on assumption
  alone — the README is the recorded evidence.
- Pack digests (sha256 over sorted `relpath + sha256(file)` for
  `.gltf`/`.glb`/`.bin`/`.png` in each pack dir — reproducibility
  anchor for this checkout, not an upstream claim):

  | Pack | files | digest |
  |---|---|---|
  | Cube World - Aug 2023 | 109 | `e18c521384582bb3c1d84042f1a89e2e58be0aaab0830e309fd9fedbcf3e39a7` |
  | Modular Character Outfits - Fantasy[Standard] | 72 | `f2966b21f28e531ec5665bf35a7eed9bd3871c81513cad69309132b847832263` |
  | Pirate Kit - Nov 2023 | 75 | `bd8f5b1cb8ed888f8d89a35202f119d63b9ed6239997187623104331f46c5896` |
  | Ultimate Modular Men- Feb 2022 | 11 | `e31e3d09cf169674d70a0159abd83612d0c28e01badcd9d4b1a0f7ae213b102f` |
  | Ultimate Modular Women - April 2022 | 10 | `82e69567246e9e4a014d5e5f3339b1876e7b88eae1de669b73980927487496f6` |
  | Universal Animation Library 2[Standard] | 5 | `332094e20af7114ade77e387a7dca2d86cc6694ea613478bd99272ad0ded2983` |
  | Zombie Apocalypse Kit - March 2024 | 65 | `23aba953abe6e051b9e48de2d5f310935ecd4b6b87927dcbb730186b8c2eceb9` |

- Conversion: same flow as above (`/tmp/opencode/convert-gltf.mjs`,
  scripts `/tmp/opencode/c2-convert.py` + `c2b-convert.py` kept out of
  the repo). 267 of 290 source files converted to single GLBs in
  `public/models/pieces/`; 23 skipped (skip log below). Raw queue
  never committed.

### Registered (after C2 completion)

Catalog totals: `buildCatalog` 129 → **314** entries (PIECES recipes
85 → 74; vendored catalog 44 → 240). Distinct GLB urls under the
loader test: **265** (`src/foundry/test/assets.test.ts`).

- **Wearable pieces (`src/lib/pieces.ts`, kind glb/glb-group):**
  Modular Fantasy outfit combos ×4 + single parts (peasant
  body/arms/legs/feet ×2 genders, ranger body/legs singles ×2 added
  this session; ranger arms/feet/hoods/pauldrons pre-existing) —
  all 20 Standard parts in the queue are covered (18 also hold
  catalog entries in `VENDORED_MODULAR_ENTRIES`). Ultimate Men ×11
  and Ultimate Women ×10 characters (human universal rig; SWAT +
  Witch spot-checked). Hair ×8 (earlier C2 section).
- **Catalog-only vendored entries (`src/foundry/catalog.ts`):**
  static packs converted this session — Cube blocks ×15, pixel
  blocks ×18, environment ×36, tools ×16, hedgehog enemy ×1; Pirate
  environment ×21, ships ×2, UI ×12, weapons ×11, enemy tentacle ×1;
  Zombie environment ×34, vehicles ×6 (173 entries,
  `VENDORED_C2B_ENTRIES`, slot `prop`). Plus earlier Pirate props
  ×16 and Zombie weapons ×10.
- **Game-character demotion (honest finding):** Pirate characters
  ×7, Zombie survivors/zombies ×12 and Cube characters ×4 were
  initially registered wearable. Resume spot-renders
  (`shots/scratch-cube/phaseC2-spot/`,
  `shots/tmp-spot-pirate/phaseC2-spot*`,
  `shots/tmp-spot-zombie/phaseC2-spot*`, all read by the implementing
  agent) show they are authored on chibi game rigs: oversized heads,
  and baked props (Anne's axe, Barbarossa's cutlass + shoulder
  parrot, Shaun's weapon cluster / single weapon) float detached
  from the hands on the humanoid skeleton; Cube legs cross outright.
  They are therefore **catalog-only** (`VENDORED_CUBECHAR_ENTRIES` +
  `VENDORED_GAMECHAR_ENTRIES`, slot `suit`, coverage 0.5) pending a
  proper retarget — registered and loader-clean, not wearable.
  `characters/scratch-cube/state.json` predates the demotion; its
  render is the misbind evidence.
- **Poses:** UAL2 `UAL2_Standard.glb` strong frames extracted as
  six asset-level presets in `src/lib/poses.ts` — `ready-idle`,
  `walk-carry`, `shield-guard`, `victory-open`, `sword-guard`,
  `overhand-throw` (extraction comments per preset; sanity-tested in
  `src/foundry/test/presets.test.ts`; listed in the panel pose chips
  via `POSE_NAMES`). Per-hero state stays targets/grips only.
  `shots/scratch-ual/phaseC2-spot/` (god-emperor in `shield-guard`)
  read: guard stance lands, props follow hands.

### Skip log (23 files, honest)

| Pack / files | Count | Reason |
|---|---|---|
| Cube Animals (Cat, Chick, Chicken, Dog, Horse, Pig, Raccoon, Sheep, Wolf) | 9 | Quadruped rigs; weighted joints (`All`, `FrontLeg/BackLeg.L/R`, `Tail`, `Leg.L/R`) have no humanoid alias — cannot bind to the 65-bone rig honestly. |
| Cube Enemies (Demon, Giant, Goblin, Skeleton, Skeleton_Armor, Wizard, Yeti, Zombie) | 8 | 7-joint lump rigs; weighted `Arm.L/R` + `Leg.L/R` unmapped. (Hedgehog's `Root`/`Body` joints do alias — converted, catalog-only above.) |
| Pirate `Characters_Shark` | 1 | Shark rig (fins/tail/jaw, 10 of 14 joints weighted-unmapped). |
| Pirate `Characters_Tentacle` | 1 | Tentacle chain rig (16 weighted-unmapped joints). (`Enemy_Tentacle` is static — converted.) |
| Zombie dogs (`Characters_GermanShepherd`, `Characters_Pug`) | 2 | Quadruped rigs (back/leg/ear chains weighted-unmapped). |
| UAL2 mannequins (`UAL2_Standard.glb`, `Mannequin_F.glb`) | 2 | Rig-reference only per mandate — poses extracted instead of registering mannequins (above). `Mannequin_F.blend` source likewise not converted (blend-only). |
| Ultimate Men/Women separated skeletal modules, `Humans_All` master, Humanoid Rigs | — | Not present in this glTF-only checkout (only `Individual Characters/` shipped in the queue); upstream those folders are FBX/.blend — no FBX converter is vendored, so skipped honestly rather than forced. The 4-modules-per-character claim in the pack docs refers to those absent folders. |
| Modular Fantasy remaining outfits (~42 parts) | — | Not in the queue at all: the free Standard license text states it contains only a portion (Ranger/Peasant); the rest is the paid Source version. The pin-zip note above stands. |

## nextgen-2 (2026-12-14) — CC0 material maps + normal/ORM policy

**Policy change:** the conversion flow above dropped normal/ORM
maps (baseColor-only). That was a self-inflicted detail loss
(Research B §4): the 13k-tri base cannot carry weave/metal detail
geometrically, so surface maps are the cheap fix. New policy: keep
normal maps at vendoring time; where a pack ships only baseColor,
supplement with curated CC0 maps (below). Procedural seeded maps
(`src/foundry/materials.ts`) remain the deterministic in-app
default for scoring renders (no async texture race); CC0 files are
the poster/upgrade path mapped in `CC0_NORMAL_MAPS`.

**Vendored 2026-12-14 via the Poly Haven API** (CC0 1.0,
https://polyhaven.com/license — API terms followed, no scraping;
per-asset pages https://polyhaven.com/a/<id>). Files live in
`public/models/materials/`, 1K JPG OpenGL-convention normals
(`nor_gl`), md5 verified against the API (`files/<id>`) on download
and re-verified with `md5sum`:

| File | Poly Haven id | Bytes | md5 |
|---|---|---|---|
| cotton_jersey_nor_gl_1k.jpg | cotton_jersey | 678670 | 2dcc9dda3b726477f607c808e52f1833 |
| knitted_fleece_nor_gl_1k.jpg | knitted_fleece | 1128139 | c76c323dc9249aaea3150f1770090c05 |
| brown_leather_nor_gl_1k.jpg | brown_leather | 863280 | b63ae0121a415c23d74eed0b07fc6065 |
| metal_plate_02_nor_gl_1k.jpg | metal_plate_02 | 183264 | ce8198004fd9409f592a7f024be0c01e |
| denim_fabric_nor_gl_1k.jpg | denim_fabric | 474669 | 9008fe723671f9cb3e6d0889eab9adb0 |
| fabric_leather_01_nor_gl_1k.jpg | fabric_leather_01 | 679548 | 1846424108d23c79a3e46a3e5fd3c6bc |
| jersey_melange_nor_gl_1k.jpg | jersey_melange | 989088 | 80ced35905a68e5e92fc1018f1078025 |

Download URLs follow `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/<id>/<id>_nor_gl_1k.jpg`.
Byte counts matched the API `size` fields exactly for all seven.
One map (cotton_jersey) was visually inspected: valid fine jersey
weave normal field. No carbon CC0 map was vendored (none suitable
in the API listing); the carbon preset stays procedural.

Spot verdicts (all PNGs read by the implementing agent):
`shots/scratch-c2/phaseC2-spot/` — SWAT kit + sigil belt + long cape
+ male pauldron + long hair multi-layer: PASS with notes (SWAT mesh
is a partial kit over bare base by design; pauldron seats, slight
flap in back view). `shots/scratch-c2f/phaseC2-spot/` — Witch +
buns on female base: PASS (ragged thigh/shoulder patches are the
source mesh's cut-out look). `shots/scratch-cube/phaseC2-spot/` —
FAIL wearable (see demotion). `shots/scratch-ual/phaseC2-spot/` —
PASS (`shield-guard`).
