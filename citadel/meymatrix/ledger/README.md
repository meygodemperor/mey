# @meymatrix/ledger

MeyMatrix open-record primitives: pure TypeScript, zero React, zero data access.

- `types.ts` — `LedgerEntry`, `LedgerScope` (person | agency | alliance |
  global), and the `LedgerQuery` filter shape.
- `ledger.ts` — `computeEntryHash` (SHA-256 over the canonical entry minus
  its hash field), `verifyChain` (link + recompute check, first bad index),
  `toCsv` (id, scope, kind, label, refId, createdAtISO, hash — quote-escaped),
  and `toJsonExport`.
- Canonicalisation and SHA-256 are copied into this package on purpose, so
  `@meymatrix/ledger` stands alone with no cross-package imports.

Consumed by the gov archive (decisions), acts, and treasury movement records.
Apps own the tables via `@meymatrix/supabase`; this package only shapes and
verifies entries in memory.

Tests: `node --test src/*.test.ts` (hash determinism, chain tamper
detection, CSV escaping). Typecheck: `tsc --noEmit`.
