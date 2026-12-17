/**
 * MeySaviour offline-first stores.
 *
 * Incidents mirror into IndexedDB (the board can be re-read offline);
 * public reports made offline land in the outbox store and sync through
 * POST /api/reports, where the server dedupes on client_report_id — a
 * retried sync can never double-file a report.
 */
import {
  createMeySyncedStore,
  meyDbPut,
  meyFlushOutbox,
  kickMeyFlush,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import type { Incident } from "./board-types";

export interface ReportPayload {
  title: string;
  kind: string;
  severity: number;
  area_name: string;
  summary: string;
  needs_summary: string;
  people_affected: number;
  reporter_label: string;
  lat: number | null;
  lng: number | null;
}

export interface ReportOutboxRow {
  id: string; // == client_report_id
  updated_at: string;
  payload: ReportPayload;
}

export const incidentStore = createMeySyncedStore<Incident>("meysaviour-incidents");
export const reportStore = createMeySyncedStore<ReportOutboxRow>("meysaviour-reports");

export function newReportId(): string {
  return crypto.randomUUID();
}

async function postReport(clientId: string, payload: ReportPayload): Promise<void> {
  const res = await fetch("/api/reports", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_report_id: clientId, ...payload }),
  });
  if (!res.ok) throw new Error(`report sync failed (${res.status})`);
}

/** Queue a report in the outbox (offline path). Returns once stored locally. */
export async function enqueueReport(row: ReportOutboxRow): Promise<void> {
  await reportStore.write(row);
  kickMeyFlush();
}

/**
 * Submit a report now; on network failure, queue it in the outbox.
 * Returns queued=true when the report is safe on-device awaiting sync.
 */
export async function submitReport(row: ReportOutboxRow): Promise<{ ok: boolean; queued: boolean }> {
  try {
    await postReport(row.id, row.payload);
    return { ok: true, queued: false };
  } catch {
    await enqueueReport(row);
    return { ok: true, queued: true };
  }
}

export async function flushMeySaviour(
  pullIncidents: () => Promise<Incident[]>,
): Promise<MeyFlushResult> {
  return meyFlushOutbox({
    stores: ["meysaviour-incidents", "meysaviour-reports"],
    async pullStore(storeName) {
      if (storeName !== "meysaviour-incidents") return [];
      const rows = await pullIncidents();
      for (const row of rows) {
        await meyDbPut("meysaviour-incidents", row as unknown as Record<string, unknown>);
      }
      return rows as unknown as Record<string, unknown>[];
    },
    async pushOp(op) {
      if (op.store !== "meysaviour-reports") return; // incident mirror is read-only
      const row = (op.payload ?? {}) as unknown as ReportOutboxRow;
      await postReport(op.rowId, row.payload ?? (op.payload as unknown as ReportPayload));
    },
  });
}
