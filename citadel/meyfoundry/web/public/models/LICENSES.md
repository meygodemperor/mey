# Models — provenance & licenses

## Base bodies (`base/`)

- `superhero-male.glb`, `superhero-female.glb` — Quaternius **Universal Base
  Characters** (Standard), Superhero Male/Female FullBody, Godot-UE glTF.
  - Author: Quaternius — https://quaternius.com/packs/universalbasecharacters.html
  - Official download: https://quaternius.itch.io/universal-base-characters
  - License: **CC0 1.0 Universal** (public domain dedication) —
    https://creativecommons.org/publicdomain/zero/1.0/
  - Conversion: external glTF+bin+textures packed into single GLBs; only
    baseColor maps kept (resized ≤1024px JPEG), normal/roughness maps dropped
    (toon shading ignores them). Geometry, skinning and the 65-joint humanoid
    rig are unchanged.
  - Note: Regular M/F bodies from the same pack are a drop-in addition here
    when the full Standard zip is vendored — same rig, same folder.

## Pieces (`pieces/`)

- `male_*` / `female_*` ranger & peasant parts — Quaternius **Modular
  Character Outfits** (ranger/peasant sets), CC0 1.0 Universal, same source
  as above. Converted glTF → single GLBs keeping only baseColor maps
  (≤1024px JPEG) exactly like the base bodies. Source mirror used for the
  conversion: https://git.daniel-diekert.com/daniel/windgeschworen
  (`assets/models/outfits/`, Quaternius CC0 packs reorganised).
- Cape, belt and emblem pieces are procedural (generated in-app from
  parameters, see `src/lib/pieces.ts`) — no external assets.
- Phase C2 packs (converted GLBs in `pieces/`, full provenance,
  digests and skip log in `VENDORED.md`): Quaternius Ultimate Modular
  Men/Women characters, Pirate Kit, Zombie Apocalypse Kit and Cube
  World assets from the CC0 `agentkaerf/FreeModels` mirror
  (HEAD `db3df04d1e4714298a09510b26fb6de6645138a2`), plus UAL2 pose
  stances extracted from `UAL2_Standard.glb` (no mannequin meshes
  registered). Pirate/Zombie/Cube game characters are catalog-only
  (chibi-rig misbind on the humanoid skeleton — see `VENDORED.md`);
  static environment/prop/weapon assets are catalog-only by design.
  All **CC0 1.0 Universal**.
