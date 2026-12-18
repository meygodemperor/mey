/**
 * RowIds whose local write has not landed server-side: ops still in the
 * outbox, PLUS ops parked in the kit dead-letter store after a server
 * refusal (403/4xx). Flush pull sweeps must treat both as pending —
 * checking the outbox alone deletes the local row of a refused write
 * (2026-12-18: grant revocation + dead-letter law ate board marks).
 */
import { meyDeadLetterOps, meyPendingOps } from "@meymatrix/pwa/sync";

export async function meyUnconvergedRowIds(store: string): Promise<Set<string>> {
  const ids = new Set(
    (await meyPendingOps()).filter((op) => op.store === store).map((op) => op.rowId),
  );
  try {
    for (const op of await meyDeadLetterOps()) {
      if (op.store === store) ids.add(op.rowId);
    }
  } catch {
    // Dead-letter store unreadable — outbox state still guards the sweep.
  }
  return ids;
}
