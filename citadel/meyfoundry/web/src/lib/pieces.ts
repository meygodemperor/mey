import type { BaseId, Colorway, Slot } from "./character-types";

export type Gender = "male" | "female";
export type PieceKind =
  | "glb"
  | "glb-group"
  | "cape"
  | "belt"
  | "emblem"
  | "bodysuit"
  | "beard"
  | "device"
  | "prop"
  | "cowl"
  | "gauntlet"
  | "boot"
  | "shorts"
  | "brows"
  | "forecurl"
  | "hairmass";

export interface PieceDef {
  id: string;
  label: string;
  slot: Slot;
  gender: Gender | "any";
  kind: PieceKind;
  /** GLB files to wear (groups wear several, bound to the shared skeleton). */
  urls?: string[];
  /** Procedural builder params (cape/belt/emblem). */
  params?: Record<string, number | string>;
}

export function genderOfBase(baseId: BaseId): Gender {
  return baseId === "superhero-female" ? "female" : "male";
}

const P = "/models/pieces";

export const PIECES: PieceDef[] = [
  // ---- suits (full outfit groups, gender-matched) ----
  {
    id: "suit-white",
    label: "White bodysuit",
    slot: "suit",
    gender: "any",
    kind: "bodysuit",
    params: { color: "#f5f2ea" },
  },
  {
    id: "suit-armored",
    label: "Armored bodysuit",
    slot: "suit",
    gender: "any",
    kind: "bodysuit",
    params: { armor: 1 },
  },
  // ---- Round-2 generation-gap recipes (matcher found no candidates) ----
  {
    id: "mask-cowl",
    label: "Ear cowl (hero mask)",
    slot: "mask",
    gender: "any",
    kind: "cowl",
    params: { ears: 1, earHeight: 0.125 },
  },
  {
    id: "gauntlet-fins",
    label: "Fin gauntlets",
    slot: "gloves",
    gender: "any",
    kind: "gauntlet",
    params: { fins: 3, finSize: 1 },
  },
  {
    id: "boots-armored",
    label: "Armored knee boots",
    slot: "boots",
    gender: "any",
    kind: "boot",
    params: { shaft: 0.06 },
  },
  {
    id: "emblem-bat",
    label: "Bat emblem",
    slot: "emblem",
    gender: "any",
    kind: "emblem",
    params: { shape: "bat" },
  },
  // ---- Round-3 generation-gap recipes (matcher found no candidates) ----
  // Two-tone shield emblem (pentagonal shield field + letterform):
  // palette roles primary = shield field + outline, accent =
  // letterform (restart-round correction: reference is a red field
  // with a pale letter). Follows the emblem-bat canvas-decal pipeline.
  {
    id: "emblem-s-shield",
    label: "S-shield emblem",
    slot: "emblem",
    gender: "any",
    kind: "emblem",
    params: { shape: "s-shield", w: 0.28, aspect: 0.82, y: 0.07 },
  },
  // Forecurl (round-3): tapered profile-sweep spit curl seated at
  // the measured hairline (points rel Head bone, garment hs-scaled
  // in the component). Face-mark entry or garment.
  {
    id: "hair-forecurl",
    label: "Forehead curl",
    slot: "mask",
    gender: "any",
    kind: "forecurl",
    params: { size: 1 },
  },
  // Brows (round-3, redesigned loop 5): tints the base rig's own
  // Eyebrows mesh (white/untextured on both bases — probed) to
  // the entry palette primary. Kind "brows" is face-only: the
  // tint applies in CharacterModel at base build (opt-in).
  {
    id: "brows-generated",
    label: "Brows (rig tint)",
    slot: "mask",
    gender: "any",
    kind: "brows",
    params: {},
  },
  // Trunks / shorts worn over a bodysuit (briefs-over-tights):
  // body-derived hip+upper-thigh shell (garment.ts trunksGarmentSpec).
  {
    id: "trunks-shorts",
    label: "Trunks / shorts layer",
    slot: "suit",
    gender: "any",
    kind: "shorts",
    params: { top: 0.05, dropFrac: 0.3, frontBoost: 0.12, innerRise: 0.06, backRise: 0.03 },
  },
  {
    id: "suit-ranger-male",
    label: "Ranger suit",
    slot: "suit",
    gender: "male",
    kind: "glb-group",
    urls: [
      `${P}/male_ranger_body.glb`,
      `${P}/male_ranger_arms.glb`,
      `${P}/male_ranger_legs.glb`,
      `${P}/male_ranger_feet_boots.glb`,
    ],
  },
  {
    id: "suit-ranger-female",
    label: "Ranger suit",
    slot: "suit",
    gender: "female",
    kind: "glb-group",
    urls: [
      `${P}/female_ranger_body.glb`,
      `${P}/female_ranger_arms.glb`,
      `${P}/female_ranger_legs.glb`,
      `${P}/female_ranger_feet.glb`,
    ],
  },
  {
    id: "suit-peasant-male",
    label: "Peasant garb",
    slot: "suit",
    gender: "male",
    kind: "glb-group",
    urls: [
      `${P}/male_peasant_body.glb`,
      `${P}/male_peasant_arms.glb`,
      `${P}/male_peasant_legs.glb`,
      `${P}/male_peasant_feet.glb`,
    ],
  },
  {
    id: "suit-peasant-female",
    label: "Peasant garb",
    slot: "suit",
    gender: "female",
    kind: "glb-group",
    urls: [
      `${P}/female_peasant_body.glb`,
      `${P}/female_peasant_arms.glb`,
      `${P}/female_peasant_legs.glb`,
      `${P}/female_peasant_feet.glb`,
    ],
  },
  // ---- cape (procedural) ----
  {
    id: "cape-classic",
    label: "Classic cape",
    slot: "cape",
    gender: "any",
    kind: "cape",
    params: { length: 1.05, topWidth: 0.42, bottomWidth: 0.62, clasps: 1 },
  },
  {
    id: "cape-long",
    label: "Ceremonial cape",
    slot: "cape",
    gender: "any",
    kind: "cape",
    params: {
      length: 1.1,
      topWidth: 0.5,
      bottomWidth: 1.62,
      clasps: 1,
      scallops: 5,
      foldDepth: 0.05,
      flarePow: 0.75,
    },
  },
  // ---- mask / hood ----
  {
    id: "mask-hood-male",
    label: "Ranger hood",
    slot: "mask",
    gender: "male",
    kind: "glb",
    urls: [`${P}/male_ranger_head_hood.glb`],
  },
  {
    id: "mask-hood-female",
    label: "Ranger hood",
    slot: "mask",
    gender: "female",
    kind: "glb",
    urls: [`${P}/female_ranger_head_hood.glb`],
  },
  // ---- belt (procedural) ----
  {
    id: "belt-classic",
    label: "Classic belt",
    slot: "belt",
    gender: "any",
    kind: "belt",
    params: { buckle: "rect", band: 0.07 },
  },
  {
    id: "belt-hex",
    label: "Hex-buckle belt",
    slot: "belt",
    gender: "any",
    kind: "belt",
    params: { buckle: "hex", band: 0.085 },
  },
  {
    id: "belt-utility",
    label: "Utility belt",
    slot: "belt",
    gender: "any",
    kind: "belt",
    params: { buckle: "rect", band: 0.075, pouches: 1 },
  },
  {
    id: "belt-sigil",
    label: "Sigil-medallion belt",
    slot: "belt",
    gender: "any",
    kind: "belt",
    params: { buckle: "sigil", band: 0.08, pouches: 1, sigil: "sun" },
  },
  // ---- gloves (ranger arms worn as armoured sleeves) ----
  {
    id: "gloves-ranger-male",
    label: "Ranger arms",
    slot: "gloves",
    gender: "male",
    kind: "glb",
    urls: [`${P}/male_ranger_arms.glb`],
  },
  {
    id: "gloves-ranger-female",
    label: "Ranger arms",
    slot: "gloves",
    gender: "female",
    kind: "glb",
    urls: [`${P}/female_ranger_arms.glb`],
  },
  // ---- boots ----
  {
    id: "boots-ranger-male",
    label: "Ranger boots",
    slot: "boots",
    gender: "male",
    kind: "glb",
    urls: [`${P}/male_ranger_feet_boots.glb`],
  },
  {
    id: "boots-ranger-female",
    label: "Ranger boots",
    slot: "boots",
    gender: "female",
    kind: "glb",
    urls: [`${P}/female_ranger_feet.glb`],
  },
  // ---- beard + forehead sigil (procedural; own slots since round 1 so
  // beard and forehead mark coexist — legacy states filing beard under
  // "mask" still render: the model dispatches on piece kind) ----
  {
    id: "mask-beard",
    label: "Beard",
    slot: "beard",
    gender: "any",
    kind: "beard",
    params: { color: "#6b4a2f", scale: 1, mustache: 1, eyes: 0 },
  },
  {
    id: "mask-forehead-eye",
    label: "Forehead sigil",
    slot: "headMark",
    gender: "any",
    kind: "emblem",
    params: { shape: "sun-eye", mount: "forehead", sigil: "sun" },
  },
  // ---- hairstyles (Phase C.2 vendored CC0, rigged to head bone;
  // bound to the shared skeleton by name like other glb pieces) ----
  { id: "hair-buzzed", label: "Buzzed hair", slot: "mask", gender: "male", kind: "glb", urls: [`${P}/../hair/hair-buzzed.glb`] },
  { id: "hair-buzzed-female", label: "Buzzed hair", slot: "mask", gender: "female", kind: "glb", urls: [`${P}/../hair/hair-buzzed-female.glb`] },
  { id: "hair-buns", label: "Hair buns", slot: "mask", gender: "female", kind: "glb", urls: [`${P}/../hair/hair-buns.glb`] },
  { id: "hair-long", label: "Long hair", slot: "mask", gender: "female", kind: "glb", urls: [`${P}/../hair/hair-long.glb`] },
  { id: "hair-simple-parted", label: "Simple parted hair", slot: "mask", gender: "male", kind: "glb", urls: [`${P}/../hair/hair-simple-parted.glb`] },
  // Generated hair mass (restart round): body-derived scalp shell
  // above an azimuth hairline curve (hairMassGarmentSpec) — slicked
  // low hairlines the asset set cannot reach. Face-hair entry only.
  {
    id: "hair-mass-slick",
    label: "Slicked hair mass (generated)",
    slot: "mask",
    gender: "any",
    kind: "hairmass",
    params: { front: 0.8, temple: 0.77, sideburn: 0.38, side: 0.4, nape: 0.2, dip: 0.045, volume: 0.0025 },
  },
  { id: "eyebrows-female", label: "Eyebrows (asset)", slot: "mask", gender: "female", kind: "glb", urls: [`${P}/../hair/eyebrows-female.glb`] },
  { id: "eyebrows-regular", label: "Eyebrows (asset)", slot: "mask", gender: "male", kind: "glb", urls: [`${P}/../hair/eyebrows-regular.glb`] },
  // Asset beard (Phase C.3): rigged CC0 Hair_Beard base mass bound
  // to the body skeleton + headScale fit, generated mustache +
  // sideburn sweeps for styling (kind "beard" -> ProceduralBeard).
  {
    id: "beard-asset",
    label: "Beard (asset + mustache)",
    slot: "beard",
    gender: "any",
    kind: "beard",
    params: { asset: 1, mustache: 1, scale: 1 },
  },
  // ---- modular pauldrons (Phase C.2 interim loose-mirror vendoring) ----
  { id: "acc-pauldrons-female", label: "Ranger pauldrons", slot: "gloves", gender: "female", kind: "glb", urls: [`${P}/female_ranger_acc_pauldrons.glb`] },
  { id: "acc-pauldron-male", label: "Ranger pauldron", slot: "gloves", gender: "male", kind: "glb", urls: [`${P}/male_ranger_acc_pauldron.glb`] },
  // ---- wrist device (procedural, gloves slot) ----
  {
    id: "device-wrist",
    label: "Wrist device",
    slot: "gloves",
    gender: "any",
    kind: "device",
    params: {},
  },
  // ---- hand props (procedural) ----
  // Prop grip params (degrees, rest-world mount rotation): slot "prop"
  // is the character's right hand = hand_r (screen-left); "propLeft" =
  // hand_l (screen-right). mountRz rotates the blade in the frontal
  // plane; tune against ?debugPose=1 hand quaternions.
  {
    id: "prop-energy-blade",
    label: "Energy blade",
    slot: "prop",
    gender: "any",
    kind: "prop",
    params: { style: "energy", mountRz: 0 },
  },
  {
    id: "prop-sword",
    label: "Sword",
    slot: "propLeft",
    gender: "any",
    kind: "prop",
    params: { style: "sword", mountRz: 18 },
  },
  // ---- emblem (procedural decal shapes) ----
  { id: "emblem-star", label: "Star", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "star" } },
  { id: "emblem-bolt", label: "Bolt", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "bolt" } },
  { id: "emblem-sun", label: "Sun MeyEye", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "sun-eye", sigil: "sun" } },
  { id: "emblem-diamond", label: "Diamond", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "diamond" } },
  { id: "emblem-eye", label: "Eye", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "eye" } },
  // ---- Phase C2 vendored packs (agentkaerf/FreeModels @ db3df04, CC0 — see public/models/VENDORED.md) ----
  { id: "modular-outfit-female-peasant", label: "Modular Outfit · Female Peasant", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/modular-outfit-female-peasant.glb"] },
  { id: "modular-outfit-female-ranger", label: "Modular Outfit · Female Ranger", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/modular-outfit-female-ranger.glb"] },
  { id: "modular-outfit-male-peasant", label: "Modular Outfit · Male Peasant", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/modular-outfit-male-peasant.glb"] },
  { id: "modular-outfit-male-ranger", label: "Modular Outfit · Male Ranger", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/modular-outfit-male-ranger.glb"] },
  { id: "ultimate-men-adventurer", label: "Ultimate Men · Adventurer", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-adventurer.glb"] },
  { id: "ultimate-men-beach", label: "Ultimate Men · Beach", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-beach.glb"] },
  { id: "ultimate-men-casual-2", label: "Ultimate Men · Casual 2", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-casual-2.glb"] },
  { id: "ultimate-men-casual-hoodie", label: "Ultimate Men · Casual Hoodie", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-casual-hoodie.glb"] },
  { id: "ultimate-men-farmer", label: "Ultimate Men · Farmer", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-farmer.glb"] },
  { id: "ultimate-men-king", label: "Ultimate Men · King", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-king.glb"] },
  { id: "ultimate-men-punk", label: "Ultimate Men · Punk", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-punk.glb"] },
  { id: "ultimate-men-spacesuit", label: "Ultimate Men · Spacesuit", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-spacesuit.glb"] },
  { id: "ultimate-men-suit", label: "Ultimate Men · Suit", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-suit.glb"] },
  { id: "ultimate-men-swat", label: "Ultimate Men · Swat", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-swat.glb"] },
  { id: "ultimate-men-worker", label: "Ultimate Men · Worker", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/ultimate-men-worker.glb"] },
  { id: "ultimate-women-adventurer", label: "Ultimate Women · Adventurer", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-adventurer.glb"] },
  { id: "ultimate-women-casual", label: "Ultimate Women · Casual", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-casual.glb"] },
  { id: "ultimate-women-formal", label: "Ultimate Women · Formal", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-formal.glb"] },
  { id: "ultimate-women-medieval", label: "Ultimate Women · Medieval", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-medieval.glb"] },
  { id: "ultimate-women-punk", label: "Ultimate Women · Punk", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-punk.glb"] },
  { id: "ultimate-women-scifi", label: "Ultimate Women · Scifi", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-scifi.glb"] },
  { id: "ultimate-women-soldier", label: "Ultimate Women · Soldier", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-soldier.glb"] },
  { id: "ultimate-women-suit", label: "Ultimate Women · Suit", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-suit.glb"] },
  { id: "ultimate-women-witch", label: "Ultimate Women · Witch", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-witch.glb"] },
  { id: "ultimate-women-worker", label: "Ultimate Women · Worker", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/ultimate-women-worker.glb"] },
  // ---- Modular Fantasy Standard single parts (Phase C2 completion) ----
  { id: "mod-peasant-body-male", label: "Peasant body (single part)", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/male_peasant_body.glb"] },
  { id: "mod-peasant-body-female", label: "Peasant body (single part)", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/female_peasant_body.glb"] },
  { id: "mod-peasant-arms-male", label: "Peasant arms (single part)", slot: "gloves", gender: "male", kind: "glb", urls: ["/models/pieces/male_peasant_arms.glb"] },
  { id: "mod-peasant-arms-female", label: "Peasant arms (single part)", slot: "gloves", gender: "female", kind: "glb", urls: ["/models/pieces/female_peasant_arms.glb"] },
  { id: "mod-peasant-legs-male", label: "Peasant legs (single part)", slot: "boots", gender: "male", kind: "glb", urls: ["/models/pieces/male_peasant_legs.glb"] },
  { id: "mod-peasant-legs-female", label: "Peasant legs (single part)", slot: "boots", gender: "female", kind: "glb", urls: ["/models/pieces/female_peasant_legs.glb"] },
  { id: "mod-peasant-feet-male", label: "Peasant feet (single part)", slot: "boots", gender: "male", kind: "glb", urls: ["/models/pieces/male_peasant_feet.glb"] },
  { id: "mod-peasant-feet-female", label: "Peasant feet (single part)", slot: "boots", gender: "female", kind: "glb", urls: ["/models/pieces/female_peasant_feet.glb"] },
  { id: "mod-ranger-body-male-single", label: "Ranger body (single part)", slot: "suit", gender: "male", kind: "glb", urls: ["/models/pieces/male_ranger_body.glb"] },
  { id: "mod-ranger-body-female-single", label: "Ranger body (single part)", slot: "suit", gender: "female", kind: "glb", urls: ["/models/pieces/female_ranger_body.glb"] },
  { id: "mod-ranger-legs-male-single", label: "Ranger legs (single part)", slot: "boots", gender: "male", kind: "glb", urls: ["/models/pieces/male_ranger_legs.glb"] },
  { id: "mod-ranger-legs-female-single", label: "Ranger legs (single part)", slot: "boots", gender: "female", kind: "glb", urls: ["/models/pieces/female_ranger_legs.glb"] },
];

export function pieceById(id: string): PieceDef | undefined {
  return PIECES.find((p) => p.id === id);
}

export function piecesForSlot(slot: Slot, baseId: BaseId): PieceDef[] {
  const gender = genderOfBase(baseId);
  return PIECES.filter(
    (p) => p.slot === slot && (p.gender === "any" || p.gender === gender),
  );
}

export interface ColorwayPreset {
  name: string;
  colors: Colorway;
}

/** Tint presets. GLB pieces multiply their texture by `primary`;
 * procedural pieces use the colours directly. "Original" = unmodified. */
export const COLORWAYS: ColorwayPreset[] = [
  { name: "Original", colors: { primary: "#ffffff", secondary: "#c9a227", accent: "#ffffff" } },
  { name: "Crimson", colors: { primary: "#ff6a5e", secondary: "#ffd94d", accent: "#ffffff" } },
  { name: "Azure", colors: { primary: "#6aa8ff", secondary: "#d7e6ff", accent: "#ffffff" } },
  { name: "Violet", colors: { primary: "#c07aff", secondary: "#ffd94d", accent: "#ffffff" } },
  { name: "Gold", colors: { primary: "#ffc94d", secondary: "#7a3b00", accent: "#ffffff" } },
  { name: "Shadow", colors: { primary: "#8a8fa8", secondary: "#cc00ff", accent: "#ffffff" } },
  { name: "Forest", colors: { primary: "#7ed491", secondary: "#c9a227", accent: "#ffffff" } },
  { name: "Ember", colors: { primary: "#ff9a3d", secondary: "#3d2b1a", accent: "#ffffff" } },
];

export const DEFAULT_COLORWAY: Colorway = COLORWAYS[0].colors;
