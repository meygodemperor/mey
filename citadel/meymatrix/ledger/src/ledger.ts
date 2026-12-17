/**
 * @meymatrix/ledger helpers (PLAN §5.2): entry hashing, chain verification,
 * and CSV/JSON export shaping. Standalone by design — canonicalisation and
 * SHA-256 are copied here rather than imported, so the package stands alone.
 */
import type { LedgerEntry } from "./types.ts";

/**
 * Deterministic JSON: object keys sorted recursively, array order kept,
 * undefined object values omitted (JSON semantics). Non-JSON values
 * (bigint, function, symbol) throw — an entry must never carry them.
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

/** Hash of an entry's canonical form minus its `hash` field. */
export async function computeEntryHash(entry: Omit<LedgerEntry, "hash">): Promise<string> {
  const { hash: _hash, ...rest } = entry as LedgerEntry;
  return sha256Hex(canonicalStringify(rest));
}

/**
 * Verify a chain in order: entry i's prevHash must equal entry i-1's hash
 * (the first entry's prevHash is the genesis link and is not checked), and
 * every entry must carry a hash that recomputes from its content (an
 * unsealed entry is bad at its own index). Returns the first bad index,
 * or -1 when the whole chain verifies.
 */
export async function verifyChain(
  entries: readonly LedgerEntry[],
): Promise<{ ok: boolean; firstBadIndex: number }> {
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (!entry.hash) return { ok: false, firstBadIndex: i };
    if (i > 0 && entry.prevHash !== entries[i - 1].hash) {
      return { ok: false, firstBadIndex: i };
    }
    const recomputed = await computeEntryHash(entry);
    if (recomputed !== entry.hash) return { ok: false, firstBadIndex: i };
  }
  return { ok: true, firstBadIndex: -1 };
}

const CSV_HEADER = "id,scope,kind,label,refId,createdAtISO,hash";

/** Quote a field when it contains a comma, quote, or line break; double internal quotes. */
function csvField(value: string | undefined): string {
  const text = value ?? "";
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * CSV export: header plus one row per entry (id, scope, kind, label, refId,
 * createdAtISO, hash), LF line endings, trailing newline. Missing optional
 * fields export as empty.
 */
export function toCsv(entries: readonly LedgerEntry[]): string {
  const rows = entries.map((entry) =>
    [
      entry.id,
      entry.scope,
      entry.kind,
      entry.label,
      entry.refId,
      entry.createdAtISO,
      entry.hash,
    ]
      .map(csvField)
      .join(","),
  );
  return [CSV_HEADER, ...rows].join("\n") + "\n";
}

/** JSON export: pretty-printed array of the entries as stored. */
export function toJsonExport(entries: readonly LedgerEntry[]): string {
  return JSON.stringify(entries, null, 2);
}
