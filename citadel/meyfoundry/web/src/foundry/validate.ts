import {
  BASES,
  type BaseId,
  type CharacterState,
  type Colorway,
  type FaceState,
  type GarmentLayer,
  type GarmentState,
  type PoseState,
  type Slot,
} from "@/lib/character-types";
import { pieceById, type PieceDef } from "@/lib/pieces";

/**
 * CharacterState v2 validation + v1→v2 migration (Phase E).
 * Pure TS. v1 = `{slots: Record<Slot, {pieceId, colors}>}` records
 * (files, API payloads, IndexedDB heroes). `loadCharacterState` is
 * the single entry point every boundary uses: v2 validates and
 * passes through; v1 migrates; garbage throws with the error list.
 *
 * Migration routing (no data loss — every v1 pieceId lands somewhere):
 *  - suit/emblem/gloves/boots/belt/cape/prop/propLeft slots → garments
 *    in layer order (bodysuit kind → underlayer; emblem → suit layer
 *    after the suit; gloves+boots → armour; props last)
 *  - beard slot → face.beard; headMark slot → face.marks
 *  - mask slot by piece: beard-kind → face.beard; eyebrows-* →
 *    face.brows; forehead-mount emblem → face.marks; else → face.hair
 *  - pose passes through (preset/targets/grips; deprecated `bones`
 *    escape hatch preserved verbatim for legacy fixtures)
 *  - garment params snapshot the recipe defaults; palette = v1 colors
 */

export const SLOT_ORDER: Slot[] = [
  "suit",
  "emblem",
  "gloves",
  "boots",
  "belt",
  "cape",
  "prop",
  "propLeft",
];

const FACE_SLOTS: Slot[] = ["mask", "beard", "headMark"];

/** Layer for a recipe wear-slot (+kind for the bodysuit underlayer). */
export function layerForSlot(slot: Slot, def?: PieceDef): GarmentLayer {
  switch (slot) {
    case "suit":
      return def?.kind === "bodysuit" ? "underlayer" : "suit";
    case "emblem":
      return "suit";
    case "gloves":
    case "boots":
      return "armour";
    case "belt":
      return "belt";
    case "cape":
      return "cape";
    case "prop":
    case "propLeft":
      return "props";
    default:
      return "suit";
  }
}

export function layerForRecipe(def: PieceDef): GarmentLayer {
  return layerForSlot(def.slot, def);
}

type V1Piece = { pieceId: string; colors?: Colorway };
type V1State = {
  baseId?: string;
  name?: string;
  seed?: number;
  pose?: PoseState;
  slots?: Partial<Record<Slot, V1Piece>>;
};

function garmentFromV1(piece: V1Piece): GarmentState {
  const def = pieceById(piece.pieceId);
  return {
    recipeId: piece.pieceId,
    ...(def?.params ? { params: { ...def.params } } : {}),
    ...(piece.colors ? { palette: { ...piece.colors } } : {}),
  };
}

type FaceRoute = "beard" | "hair" | "brows" | "mark";

function routeFacePiece(slot: Slot, pieceId: string): FaceRoute {
  const def = pieceById(pieceId);
  if (slot === "beard") return "beard";
  if (slot === "headMark") return "mark";
  // mask slot routing by piece identity/kind
  if (def?.kind === "beard") return "beard";
  if (pieceId.startsWith("eyebrows-")) return "brows";
  if (def?.kind === "emblem" && def.params?.mount === "forehead") return "mark";
  return "hair";
}

/** Migrate a v1 slots-shaped record to v2. Tolerant of missing fields. */
export function migrateV1ToV2(raw: unknown): CharacterState {
  const v1 = (raw ?? {}) as V1State;
  const slots = v1.slots ?? {};
  const garments: GarmentState[] = [];
  for (const slot of SLOT_ORDER) {
    const piece = slots[slot];
    if (piece?.pieceId) garments.push(garmentFromV1(piece));
  }
  const face: FaceState = { marks: [] };
  for (const slot of FACE_SLOTS) {
    const piece = slots[slot];
    if (!piece?.pieceId) continue;
    const entry = garmentFromV1(piece);
    switch (routeFacePiece(slot, piece.pieceId)) {
      case "beard":
        face.beard = entry;
        break;
      case "brows":
        face.brows = entry;
        break;
      case "mark":
        face.marks.push(entry);
        break;
      default:
        face.hair = entry;
    }
  }
  const baseId = (Object.keys(BASES) as BaseId[]).includes(v1.baseId as BaseId)
    ? (v1.baseId as BaseId)
    : "superhero-male";
  return {
    version: 2,
    baseId,
    name: typeof v1.name === "string" && v1.name ? v1.name : "Untitled hero",
    seed: typeof v1.seed === "number" ? v1.seed : 66,
    ...(v1.pose ? { pose: v1.pose } : {}),
    garments,
    face,
  };
}

const HEX_RE = /^#[0-9a-f]{6}$/i;

function isGarmentEntry(v: unknown): v is GarmentState {
  if (!v || typeof v !== "object") return false;
  const g = v as Record<string, unknown>;
  if (typeof g.recipeId !== "string" || !g.recipeId) return false;
  if (g.palette !== undefined) {
    if (!g.palette || typeof g.palette !== "object") return false;
    const p = g.palette as Record<string, unknown>;
    for (const role of ["primary", "secondary", "accent"]) {
      if (p[role] !== undefined && (typeof p[role] !== "string" || !HEX_RE.test(p[role] as string))) {
        return false;
      }
    }
  }
  return true;
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

/** Structural validation of a v2 character state. */
export function validateV2(state: unknown): ValidationResult {
  const errors: string[] = [];
  if (!state || typeof state !== "object") {
    return { ok: false, errors: ["state is not an object"] };
  }
  const c = state as Record<string, unknown>;
  if (c.version !== 2) errors.push("version must be 2");
  if (typeof c.baseId !== "string" || !(c.baseId in BASES)) {
    errors.push(`unknown baseId: ${String(c.baseId)}`);
  }
  if (typeof c.name !== "string") errors.push("name must be a string");
  if (typeof c.seed !== "number") errors.push("seed must be a number");
  if (!Array.isArray(c.garments)) {
    errors.push("garments must be an array");
  } else {
    c.garments.forEach((g, i) => {
      if (!isGarmentEntry(g)) errors.push(`garments[${i}] is not a valid garment entry`);
    });
  }
  const face = c.face as Record<string, unknown> | null;
  if (!face || typeof face !== "object") {
    errors.push("face must be an object");
  } else {
    for (const field of ["hair", "beard", "brows"] as const) {
      if (face[field] !== undefined && !isGarmentEntry(face[field])) {
        errors.push(`face.${field} is not a valid garment entry`);
      }
    }
    if (!Array.isArray(face.marks)) {
      errors.push("face.marks must be an array");
    } else {
      face.marks.forEach((m, i) => {
        if (!isGarmentEntry(m)) errors.push(`face.marks[${i}] is not a valid garment entry`);
      });
    }
  }
  if (c.palette !== undefined) {
    if (!c.palette || typeof c.palette !== "object") {
      errors.push("palette must be an object");
    } else {
      const p = c.palette as Record<string, unknown>;
      for (const [role, value] of Object.entries(p)) {
        if (typeof value !== "string" || !HEX_RE.test(value)) {
          errors.push(`palette.${role} must be a #rrggbb hex colour`);
        }
      }
    }
  }
  if (c.pose !== undefined && (typeof c.pose !== "object" || c.pose === null)) {
    errors.push("pose must be an object");
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Single load entry point: v2 validates through; v1 migrates;
 * anything else throws an Error listing validation failures.
 */
export function loadCharacterState(raw: unknown): CharacterState {
  if (raw && typeof raw === "object" && (raw as Record<string, unknown>).version === 2) {
    const { ok, errors } = validateV2(raw);
    if (!ok) throw new Error(`invalid v2 character state: ${errors.join("; ")}`);
    return raw as CharacterState;
  }
  // Heuristic: slots-shaped records are v1.
  if (raw && typeof raw === "object" && "slots" in (raw as Record<string, unknown>)) {
    return migrateV1ToV2(raw);
  }
  const { errors } = validateV2(raw);
  throw new Error(`unrecognised character state: ${errors.join("; ") || "not v1 or v2"}`);
}

/** Effective palette for an entry: global overrides under entry palette. */
export function entryPalette(
  state: CharacterState,
  entry: GarmentState,
): Colorway {
  return {
    primary: entry.palette?.primary ?? state.palette?.primary ?? "#ffffff",
    secondary: entry.palette?.secondary ?? state.palette?.secondary ?? "#c9a227",
    accent: entry.palette?.accent ?? state.palette?.accent ?? "#ffffff",
  };
}
