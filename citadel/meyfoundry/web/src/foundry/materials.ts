/**
 * Procedural material maps + channel packing (nextgen-2 T3.2/T5.2/T1.5).
 *
 * Pure TS, seeded (never Math.random — deterministic renders depend
 * on the state seed), Node-testable: every generator returns raw
 * Uint8Array pixel data; the browser wraps it in DataTextures, Node
 * tooling writes it straight out. No canvas, no DOM, no deps.
 *
 * Maps:
 *  - trim strip (1024x128): albedo ridge + stitch dash rows + feathered
 *    alpha edges (u = metres along the seam, texture wraps in u);
 *    matching Sobel normal map from the same height profile.
 *  - fabric/metal presets: seeded weave/ballistic/padded/carbon/
 *    leather/brushed height fields -> tangent-space normal maps for
 *    MeshToonMaterial (small normalScale reads as cloth in toon).
 *  - channel-packed emblem masks (R=fill, G=keyline, B=accent).
 */

/** Deterministic LCG (same family as the cape texture speckle). */
export function seededRng(seed: number): () => number {
  let s = (seed >>> 0) || 66;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

export interface PixelData {
  data: Uint8Array;
  width: number;
  height: number;
}

/** Sobel height -> tangent-space normal (OpenGL +Y convention for
 * three.js; texture colourSpace stays NoColorSpace at upload). */
export function heightToNormal(
  height: Float32Array,
  width: number,
  hgt: number,
  strength = 2.0,
): Uint8Array {
  const out = new Uint8Array(width * hgt * 4);
  const at = (x: number, y: number) => {
    const cx = Math.min(width - 1, Math.max(0, x));
    const cy = Math.min(hgt - 1, Math.max(0, y));
    return height[cy * width + cx] ?? 0;
  };
  for (let y = 0; y < hgt; y++) {
    for (let x = 0; x < width; x++) {
      const dx =
        (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) -
        (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const dy =
        (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) -
        (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      const nx = -dx * strength, ny = -dy * strength, nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const i = (y * width + x) * 4;
      out[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      out[i + 3] = 255;
    }
  }
  return out;
}

/**
 * Trim-sheet strip (T3.2): one reusable 1024x128 texture for every
 * seam ribbon. u wraps per metre (ribbon UV u = arc length), so
 * stitch period is world-consistent (~9mm dashes).
 * Albedo: near-white base (multiplies the seam colour), raised centre
 * ridge shading, two stitch-dash rows, centre groove, alpha feather
 * at the v edges so ribbon edges melt into the garment.
 */
export function trimStripData(
  width = 1024,
  height = 128,
): { albedo: PixelData; normal: PixelData } {
  const albedo = new Uint8Array(width * height * 4);
  const heightField = new Float32Array(width * height);
  const dashPeriod = Math.round(width / 110); // ~9.3mm at 1m/1024px
  for (let y = 0; y < height; y++) {
    const v = y / (height - 1); // 0 top .. 1 bottom (matches uv v across)
    // ridge profile across the strip: crown at centre, feathered edges
    const ridge = Math.sin(Math.PI * v);
    const alphaProfile = Math.min(1, Math.max(0, Math.min(v, 1 - v) / 0.06));
    const alpha = Math.round(255 * Math.pow(alphaProfile, 0.7));
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let shade = 0.84 + 0.16 * ridge;
      let hgt = ridge * 0.8;
      // centre groove pressed into the ridge
      const groove = Math.exp(-Math.pow((v - 0.5) / 0.018, 2));
      shade *= 1 - groove * 0.18;
      hgt -= groove * 0.35;
      // stitch dash rows at v=0.27 / 0.73: raised dashes, albedo darkening
      for (const rowV of [0.27, 0.73]) {
        const rowDist = Math.abs(v - rowV);
        if (rowDist < 0.035) {
          const inDash = x % dashPeriod < dashPeriod * 0.55;
          if (inDash) {
            shade *= 0.72;
            hgt += 0.25 * (1 - rowDist / 0.035);
          }
        }
      }
      const c = Math.max(0, Math.min(255, Math.round(255 * shade)));
      albedo[i] = c;
      albedo[i + 1] = c;
      albedo[i + 2] = c;
      albedo[i + 3] = alpha;
      heightField[y * width + x] = hgt;
    }
  }
  const normalData = heightToNormal(heightField, width, height, 1.6);
  return {
    albedo: { data: albedo, width, height },
    normal: { data: normalData, width, height },
  };
}

export type MaterialPresetId =
  | "fabric"
  | "ballistic"
  | "padded"
  | "carbon"
  | "leather"
  | "brushed";

export interface MaterialPreset {
  id: MaterialPresetId;
  label: string;
  /** MeshToonMaterial normalScale magnitude (subtle in toon banding) */
  normalScale: number;
  /** weave cell size in px at 256px map */
  cell: number;
}

export const MATERIAL_PRESETS: Record<MaterialPresetId, MaterialPreset> = {
  fabric: { id: "fabric", label: "Fabric weave", normalScale: 0.32, cell: 6 },
  ballistic: { id: "ballistic", label: "Ballistic weave", normalScale: 0.45, cell: 10 },
  padded: { id: "padded", label: "Padded rubber", normalScale: 0.5, cell: 16 },
  carbon: { id: "carbon", label: "Carbon twill", normalScale: 0.4, cell: 8 },
  leather: { id: "leather", label: "Leather grain", normalScale: 0.35, cell: 5 },
  brushed: { id: "brushed", label: "Brushed metal", normalScale: 0.22, cell: 3 },
};

export function materialPreset(id: unknown): MaterialPreset {
  return MATERIAL_PRESETS[id as MaterialPresetId] ?? MATERIAL_PRESETS.fabric;
}

/**
 * Vendored CC0 1K normal maps (nextgen-2 T5.1, Poly Haven CC0 via
 * their API; provenance + md5 in public/models/VENDORED.md).
 * Preset -> richest available CC0 map. The procedural generators
 * above remain the deterministic in-app default (no async texture
 * race in scoring renders); these files are the poster/upgrade path.
 */
export const CC0_NORMAL_MAPS: Partial<Record<MaterialPresetId, string>> = {
  fabric: "/models/materials/cotton_jersey_nor_gl_1k.jpg",
  ballistic: "/models/materials/denim_fabric_nor_gl_1k.jpg",
  padded: "/models/materials/knitted_fleece_nor_gl_1k.jpg",
  leather: "/models/materials/brown_leather_nor_gl_1k.jpg",
  brushed: "/models/materials/metal_plate_02_nor_gl_1k.jpg",
};

/**
 * Seeded procedural normal map for a material preset: a height field
 * per preset family (plain weave checker, coarse ballistic, padded
 * pebble bumps, 2x2 carbon twill diagonals, leather noise cells,
 * brushed horizontal streaks) converted via Sobel.
 */
export function presetNormalData(
  id: MaterialPresetId,
  size = 256,
  seed = 66,
): PixelData {
  const preset = materialPreset(id);
  const cell = preset.cell;
  const rnd = seededRng(seed);
  const heightField = new Float32Array(size * size);
  // per-cell random seeds for pebble/leather families
  const cellsX = Math.ceil(size / cell) + 2;
  const cellRand = new Float32Array(cellsX * cellsX);
  for (let i = 0; i < cellRand.length; i++) cellRand[i] = rnd();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let hgt = 0;
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      const fx = (x % cell) / cell, fy = (y % cell) / cell;
      const cellSeed = cellRand[cy * cellsX + cx] ?? 0.5;
      switch (preset.id) {
        case "fabric":
          hgt = ((cx + cy) % 2 === 0 ? fy : fx) * 0.7 + cellSeed * 0.15;
          break;
        case "ballistic":
          hgt = Math.abs(Math.sin((x / cell) * Math.PI)) * Math.abs(Math.cos((y / cell) * Math.PI)) * 0.8 + cellSeed * 0.2;
          break;
        case "padded": {
          const dx = fx - 0.5, dy = fy - 0.5;
          hgt = Math.max(0, 1 - Math.hypot(dx, dy) * 2) * (0.6 + cellSeed * 0.4);
          break;
        }
        case "carbon": {
          const twill = ((cx + cy * 2) % 4) < 2;
          hgt = (twill ? fx : fy) * 0.85 + cellSeed * 0.08;
          break;
        }
        case "leather":
          hgt = cellSeed * 0.7 + Math.sin(x * 0.35 + cellSeed * 9) * Math.cos(y * 0.31) * 0.15;
          break;
        case "brushed":
          hgt = 0.5 + Math.sin(y * 1.7 + cellSeed * 4) * 0.2 + (x % 7 === 0 ? 0.15 : 0);
          break;
      }
      heightField[y * size + x] = hgt;
    }
  }
  return { data: heightToNormal(heightField, size, size, 2.2), width: size, height: size };
}

/**
 * Channel-packed emblem mask (T1.5): R = primary fill mask,
 * G = keyline/outline mask, B = accent mask (grayscale inputs already
 * in 0..255). Alpha = coverage clamp(R+G+B) so AA edges feather.
 * Tinting happens in-material (uniforms) so recolouring is free.
 */
export function packMaskChannels(
  masks: { r: Uint8Array; g: Uint8Array; b: Uint8Array },
  width: number,
  height: number,
): Uint8Array {
  const out = new Uint8Array(width * height * 4);
  const n = width * height;
  for (let i = 0; i < n; i++) {
    const r = masks.r[i] ?? 0;
    const g = masks.g[i] ?? 0;
    const b = masks.b[i] ?? 0;
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = Math.min(255, r + g + b);
  }
  return out;
}
