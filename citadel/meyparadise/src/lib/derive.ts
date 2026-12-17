/**
 * Pure derivations for MeyParadise — the routines engine's threshold
 * test and the ledger's derived energy costs. Client-safe (no server
 * imports) so the proof harness and the API route share one truth.
 */
import type { LedgerEntryView, LedgerRowView, MeterEntryView } from "./board-types";

/** Deterministic threshold test: does `value` cross `operator threshold`? */
export function crosses(value: number, operator: string, threshold: number): boolean {
  switch (operator) {
    case ">":
      return value > threshold;
    case ">=":
      return value >= threshold;
    case "<":
      return value < threshold;
    case "<=":
      return value <= threshold;
    case "=":
      return value === threshold;
    default:
      return false;
  }
}

/** Daily energy cost in cents, derived from the meter row's own tariff snapshot. */
export function deriveMeterCostCents(kwh: number, tariffCentsPerKwh: number): number {
  return Math.round(kwh * tariffCentsPerKwh);
}

/**
 * The running ledger: one derived row per meter entry (energy cost)
 * plus every manually entered cost. Total = sum of all rows. Nothing
 * here is stored — the proof script recomputes the same sums from the
 * raw meter/ledger rows and requires equality.
 */
export function deriveLedgerRows(
  meterEntries: MeterEntryView[],
  ledgerEntries: LedgerEntryView[],
): { rows: LedgerRowView[]; totalCents: number } {
  const rows: LedgerRowView[] = [
    ...meterEntries.map((m) => ({
      id: `meter-${m.id}`,
      label: `Energy — ${m.day}`,
      detail: `${m.kwh} kWh × ${m.tariffCentsPerKwh}c/kWh (meter-derived)`,
      amountCents: m.costCents,
      kind: "energy",
      day: m.day,
      origin: "meter-derived" as const,
    })),
    ...ledgerEntries.map((l) => ({
      id: `manual-${l.id}`,
      label: l.label,
      detail: `${l.kind} · entered by ${l.createdByName}`,
      amountCents: l.amountCents,
      kind: l.kind,
      day: l.day,
      origin: "manual" as const,
    })),
  ].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  return { rows, totalCents: rows.reduce((sum, r) => sum + r.amountCents, 0) };
}
