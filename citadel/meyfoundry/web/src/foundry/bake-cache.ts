/**
 * Content-hash geometry bake cache (nextgen-2 T4.1; Research B §6.2).
 * Pure-TS builders in src/foundry/ are deterministic functions of
 * (base geometry, recipe params, plan anchors) — caching by a
 * content hash means a loop editing ONE part rebuilds ONE part.
 * In-session memory cache (the harness reloads per screenshot, so
 * this pays within a mount and across part-studio angle switches
 * on one page).
 *
 * Disk persistence (SYSTEM-FIXES F2.4): the warm render daemon keeps
 * one page alive across loops, but a daemon RESTART used to rebuild
 * every garment. Entries for the two shared geometry caches are now
 * serialized (attributes + index, typed-array faithful) to disk via
 * the /api/bake-cache route (shots/.bake-cache/, gitignored) and
 * hydrated back into memory before the first render. Keys must be
 * stable across page loads for this to hit — see
 * `geometryFingerprint` (a GLTF `uuid` is per-load random and must
 * never be a cache key on its own).
 *
 * Contract: builders whose output the caller MUTATES (translate,
 * attribute injection) must opt into `cloneOnHit` — the cache keeps
 * the master geometry pristine and hands out clones.
 */
import * as THREE from "three";

export function hashString(s: string): string {
  // FNV-1a 32-bit, hex — stable across runs/machines for cache keys
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function hashParts(parts: readonly (string | number | boolean)[]): string {
  return hashString(parts.map((p) => String(p)).join("|"));
}

export function roundKey(v: number, digits = 4): string {
  const f = Math.pow(10, digits);
  return String(Math.round(v * f) / f);
}

export function vecKey(v: { x: number; y: number; z: number }): string {
  return `${roundKey(v.x)},${roundKey(v.y)},${roundKey(v.z)}`;
}

/**
 * Stable cross-load fingerprint of a source geometry: FNV-1a over
 * quantized position components + vertex counts of every attribute.
 * REPLACES geo.uuid in cache keys — uuids are minted per GLTF load,
 * so uuid-keyed entries could never survive a page reload and disk
 * persistence would be dead code. Deterministic GLTF parsing makes
 * the position stream identical across loads of the same asset.
 */
export function geometryFingerprint(geo: {
  attributes: Record<string, { array: ArrayLike<number>; count: number } | undefined>;
  index?: { count: number } | null;
}): string {
  let h = 0x811c9dc5;
  const mix = (n: number) => {
    h ^= n & 0xffffffff;
    h = Math.imul(h, 0x01000193) >>> 0;
  };
  const pos = geo.attributes.position;
  if (pos) {
    const a = pos.array;
    for (let i = 0; i < a.length; i++) mix(Math.round(a[i] * 10000));
  }
  for (const name of Object.keys(geo.attributes).sort()) {
    const at = geo.attributes[name];
    if (at) mix(at.count * 31 + name.length);
  }
  mix(geo.index?.count ?? 0);
  return h.toString(16).padStart(8, "0");
}

export type SerializedGeometry = {
  v: 1;
  index: number[] | null;
  attributes: Record<
    string,
    {
      itemSize: number;
      dtype: "f32" | "f64" | "u8" | "i8" | "u16" | "i16" | "u32" | "i32";
      data: number[];
    }
  >;
  projector?: string;
};

const DTYPE_OF = (arr: ArrayLike<number>): SerializedGeometry["attributes"][string]["dtype"] | null =>
  arr instanceof Float32Array
    ? "f32"
    : arr instanceof Float64Array
      ? "f64"
      : arr instanceof Uint8Array
        ? "u8"
        : arr instanceof Int8Array
          ? "i8"
          : arr instanceof Uint16Array
            ? "u16"
            : arr instanceof Int16Array
              ? "i16"
              : arr instanceof Uint32Array
                ? "u32"
                : arr instanceof Int32Array
                  ? "i32"
                  : null;

const CTOR_OF: Record<SerializedGeometry["attributes"][string]["dtype"], new (n: number) => ArrayLike<number>> = {
  f32: Float32Array,
  f64: Float64Array,
  u8: Uint8Array,
  i8: Int8Array,
  u16: Uint16Array,
  i16: Int16Array,
  u32: Uint32Array,
  i32: Int32Array,
};

/** Serialize a baked BufferGeometry for disk. Returns null for
 * anything oversized (>1MB JSON) — the entry simply stays memory-only. */
export function serializeGeometry(geo: THREE.BufferGeometry): SerializedGeometry | null {
  const attributes: SerializedGeometry["attributes"] = {};
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const dtype = DTYPE_OF(attr.array as ArrayLike<number>);
    if (!dtype) return null;
    attributes[name] = { itemSize: attr.itemSize, dtype, data: Array.from(attr.array as Iterable<number>) };
  }
  const payload: SerializedGeometry = {
    v: 1,
    index: geo.index ? Array.from(geo.index.array as Iterable<number>) : null,
    attributes,
    ...(typeof geo.userData?.projector === "string" ? { projector: geo.userData.projector } : {}),
  };
  if (JSON.stringify(payload).length > 1_000_000) return null;
  return payload;
}

export function deserializeGeometry(p: SerializedGeometry): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  for (const [name, at] of Object.entries(p.attributes)) {
    const Ctor = CTOR_OF[at.dtype] as unknown as new (data: number[]) => THREE.TypedArray;
    geo.setAttribute(name, new THREE.BufferAttribute(new Ctor(at.data), at.itemSize));
  }
  if (p.index) geo.setIndex(p.index);
  if (p.projector) geo.userData.projector = p.projector;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

type BakePersistSink = (
  cacheName: string,
  key: string,
  payload: SerializedGeometry,
) => void;
let persistSink: BakePersistSink | null = null;
let hydrating = false;
export function setBakeCachePersistSink(fn: BakePersistSink | null): void {
  persistSink = fn;
}

interface CacheEntry<T> {
  value: T;
}

export class BakeCache<T> {
  private map = new Map<string, CacheEntry<T>>();
  hits = 0;
  misses = 0;
  builds = 0;

  constructor(
    private maxEntries = 256,
    private cacheName = "",
  ) {}

  get(key: string): T | undefined {
    const e = this.map.get(key);
    if (e) {
      this.hits++;
      // refresh LRU order
      this.map.delete(key);
      this.map.set(key, e);
      return e.value;
    }
    this.misses++;
    return undefined;
  }

  set(key: string, value: T): void {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, { value });
    while (this.map.size > this.maxEntries) {
      const oldest = this.map.keys().next().value;
      if (oldest === undefined) break;
      this.map.delete(oldest);
    }
    // Disk persistence (F2.4): geometry-bearing named caches hand a
    // serialized copy to the sink (registered by the render page);
    // hydration re-entry is suppressed so a reload never re-POSTs.
    if (persistSink && !hydrating && this.cacheName && value instanceof THREE.BufferGeometry) {
      try {
        const payload = serializeGeometry(value);
        if (payload) persistSink(this.cacheName, key, payload);
      } catch {
        /* persistence is best-effort; memory cache stands */
      }
    }
  }

  /** Build-through read. `cloneOnHit` clones cached values (geometry
   * builders whose callers translate/mutate the result). */
  getOrBuild(
    key: string,
    builder: () => T,
    opts: { cloneOnHit?: (v: T) => T } = {},
  ): T {
    const hit = this.get(key);
    if (hit !== undefined) {
      return opts.cloneOnHit ? opts.cloneOnHit(hit) : hit;
    }
    this.builds++;
    const value = builder();
    this.set(key, value);
    return opts.cloneOnHit ? opts.cloneOnHit(value) : value;
  }

  clear(): void {
    this.map.clear();
    this.hits = 0;
    this.misses = 0;
    this.builds = 0;
  }

  get size(): number {
    return this.map.size;
  }

  stats(): { hits: number; misses: number; builds: number; size: number } {
    return { hits: this.hits, misses: this.misses, builds: this.builds, size: this.size };
  }
}

/** Shared caches for the expensive pure-TS builders. */
export const decalBakeCache = new BakeCache<THREE.BufferGeometry>(256, "decal");
export const ribbonBakeCache = new BakeCache<THREE.BufferGeometry>(256, "ribbon");

export type BakeCacheEntry = { cache: string; key: string; payload: SerializedGeometry };

/** Hydrate the shared geometry caches from disk entries (fetched by
 * the render page from /api/bake-cache before first render). Returns
 * per-cache counts loaded. Malformed entries are skipped, never thrown. */
export function hydrateBakeCaches(entries: BakeCacheEntry[]): { decal: number; ribbon: number } {
  const caches: Record<string, BakeCache<THREE.BufferGeometry>> = {
    decal: decalBakeCache,
    ribbon: ribbonBakeCache,
  };
  const loaded = { decal: 0, ribbon: 0 };
  hydrating = true;
  try {
    for (const e of entries) {
      const cache = caches[e.cache];
      if (!cache || typeof e.key !== "string" || !e.payload || e.payload.v !== 1) continue;
      try {
        cache.set(e.key, deserializeGeometry(e.payload));
        loaded[e.cache as keyof typeof loaded]++;
      } catch {
        /* skip corrupt entry */
      }
    }
  } finally {
    hydrating = false;
  }
  return loaded;
}
