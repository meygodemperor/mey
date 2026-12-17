/**
 * @meymatrix/gov hashing (PLAN §8.10): canonical JSON + SHA-256 snapshot
 * hashes + per-scope chain verification. Tamper evidence for the archive.
 */
import type { ArchivalSnapshot, ArchivalSnapshotInput } from "./types.ts";

/**
 * Deterministic JSON: object keys sorted recursively, array order kept,
 * undefined object values omitted (JSON semantics). Non-JSON values
 * (bigint, function, symbol) throw — a snapshot must never carry them.
 */
export function canonicalStringify(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    const items = value.map((item) => (item === undefined ? "null" : canonicalStringify(item)));
    return `[${items.join(",")}]`;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const parts = entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringify(v)}`);
    return `{${parts.join(",")}}`;
  }
  throw new TypeError(`canonicalStringify: unsupported type ${typeof value}`);
}

/** SHA-256 hex (lowercase) of a string, via WebCrypto. */
export async function sha256Hex(input: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Build one chained archival snapshot: `prevHash` links the previous
 * decision in the scope chain (null for the first), and `hash` is the
 * SHA-256 of the canonical snapshot minus the hash field.
 */
export async function buildArchivalSnapshot(
  input: ArchivalSnapshotInput,
  prevHash: string | null,
): Promise<ArchivalSnapshot> {
  const base: Omit<ArchivalSnapshot, "hash"> = { ...input, prevHash };
  const hash = await sha256Hex(canonicalStringify(base));
  return { ...base, hash };
}

/**
 * Verify a chain in order: each snapshot's prevHash must equal the previous
 * snapshot's hash (the first snapshot's prevHash is the genesis link and is
 * not checked), and each hash must recompute from its canonical content.
 * Returns the first bad index, or -1 when the whole chain verifies.
 */
export async function verifyChain(
  snapshots: readonly ArchivalSnapshot[],
): Promise<{ ok: boolean; firstBadIndex: number }> {
  for (let i = 0; i < snapshots.length; i += 1) {
    const snapshot = snapshots[i];
    if (i > 0 && snapshot.prevHash !== snapshots[i - 1].hash) {
      return { ok: false, firstBadIndex: i };
    }
    const { hash, ...rest } = snapshot;
    const recomputed = await sha256Hex(canonicalStringify(rest));
    if (recomputed !== hash) return { ok: false, firstBadIndex: i };
  }
  return { ok: true, firstBadIndex: -1 };
}
