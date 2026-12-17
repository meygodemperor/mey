/**
 * @meymatrix/ledger types — open-record entry shapes (PLAN §5.2).
 * Pure data contracts; hashing/export behaviour lives in ledger.ts.
 */

/** Whose slice of the open record an entry belongs to. */
export type LedgerScope = "person" | "agency" | "alliance" | "global";

/**
 * One hash-chained open-record entry. `hash` covers the canonical entry
 * minus the hash field; `prevHash` links the previous entry in the chain
 * (null/absent for the genesis entry).
 */
export interface LedgerEntry {
  id: string;
  scope: LedgerScope;
  kind: string;
  label: string;
  refId?: string;
  createdAtISO: string;
  payload?: unknown;
  prevHash?: string | null;
  hash?: string;
}

/** Optional filter shape for app-side ledger queries (PLAN §5.2). */
export interface LedgerQuery {
  scope?: LedgerScope;
  kind?: string;
  refId?: string;
}
