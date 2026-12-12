/**
 * Composer — the one pure module for derived points. Imported by the
 * Hero seat (instant feedback), the upsert route handler (the gate) and
 * the Council checker, so the numbers can never drift between surfaces.
 * Nothing here is stored: pool − Σ chosen-tier costs is always derived.
 */
import type { CalendarConfig, GrantRow, PowerRow, Tier } from "./board-types";

export interface ComposerLine {
  powerId: string;
  powerName: string;
  tierIndex: number;
  tierLabel: string;
  cost: number;
}

export interface ComposerTotals {
  pool: number;
  spent: number;
  remaining: number;
  overage: number;
  overdrawn: boolean;
  lines: ComposerLine[];
}

export function tierCost(power: Pick<PowerRow, "tiers">, tierIndex: number): number {
  const tier: Tier | undefined = Array.isArray(power.tiers) ? power.tiers[tierIndex] : undefined;
  return tier && Number.isFinite(tier.cost) ? tier.cost : 0;
}

export function computeComposer(
  pool: number,
  powers: Pick<PowerRow, "id" | "name" | "tiers">[],
  grants: Pick<GrantRow, "power_id" | "tier_index">[],
): ComposerTotals {
  const byId = new Map(powers.map((p) => [p.id, p]));
  const lines: ComposerLine[] = [];
  let spent = 0;
  for (const g of grants) {
    const power = byId.get(g.power_id);
    if (!power) continue;
    const cost = tierCost(power, g.tier_index);
    const label = power.tiers[g.tier_index]?.label ?? `Tier ${g.tier_index + 1}`;
    lines.push({ powerId: power.id, powerName: power.name, tierIndex: g.tier_index, tierLabel: label, cost });
    spent += cost;
  }
  const remaining = pool - spent;
  return {
    pool,
    spent,
    remaining,
    overage: remaining < 0 ? -remaining : 0,
    overdrawn: remaining < 0,
    lines,
  };
}

/** Would adding/changing this grant overdraw the pool? (Route gate.) */
export function overageIf(
  pool: number,
  powers: Pick<PowerRow, "id" | "name" | "tiers">[],
  grants: Pick<GrantRow, "power_id" | "tier_index">[],
  candidate: Pick<GrantRow, "power_id" | "tier_index">,
): ComposerTotals {
  const rest = grants.filter((g) => g.power_id !== candidate.power_id);
  return computeComposer(pool, powers, [...rest, candidate]);
}

/** Ordinal day number on the user's calendar (timeline order derives). */
export function calendarSortKey(
  config: CalendarConfig | null | undefined,
  era: number,
  month: number,
  day: number,
): number {
  const eras = config?.eras ?? [];
  let key = 0;
  for (let e = 0; e < era && e < eras.length; e += 1) {
    for (const m of eras[e].months) key += Math.max(1, m.days || 1);
  }
  const eraRow = eras[era];
  if (eraRow) {
    for (let m = 0; m < month && m < eraRow.months.length; m += 1) {
      key += Math.max(1, eraRow.months[m].days || 1);
    }
  } else {
    key += era * 10000 + month * 400;
  }
  return key + Math.max(1, day);
}

export function formatCalendarDate(
  config: CalendarConfig | null | undefined,
  era: number,
  month: number,
  day: number,
): string {
  const eraRow = config?.eras?.[era];
  const monthRow = eraRow?.months?.[month];
  const eraName = eraRow?.name ?? `Era ${era + 1}`;
  const monthName = monthRow?.name ?? `Month ${month + 1}`;
  return `${eraName} · ${monthName} · day ${day}`;
}

/** Sanitize user-authored tier definitions (labels kept, costs ≥ 0 ints). */
export function sanitizeTiers(input: unknown): Tier[] {
  if (!Array.isArray(input)) return [];
  const out: Tier[] = [];
  for (const t of input.slice(0, 12)) {
    if (!t || typeof t !== "object") continue;
    const rec = t as Record<string, unknown>;
    const label = typeof rec.label === "string" ? rec.label.trim().slice(0, 40) : "";
    const costRaw = Number(rec.cost);
    const cost = Number.isFinite(costRaw) ? Math.max(0, Math.trunc(costRaw)) : 0;
    if (label) out.push({ label, cost });
  }
  return out;
}
