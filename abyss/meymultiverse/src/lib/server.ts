/**
 * Server helpers for route handlers — the only write path. Every handler
 * resolves the session user + workspace membership itself (401/403 JSON),
 * then writes through the user-scoped server client so RLS is the
 * backstop. Service-role access is reserved for rows RLS deliberately
 * denies to clients (findings, activity) and storage uploads, and only
 * after the membership check above has passed.
 */
import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { ROLE_RANK, type MemberRole } from "./board-types";

export { ROLE_RANK };

export async function sessionUser(): Promise<{ user: User; supabase: SupabaseClient } | null> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return { user: data.user, supabase };
}

export async function membershipOf(
  supabase: SupabaseClient,
  userId: string,
  workspaceId: string,
): Promise<MemberRole | null> {
  const { data } = await supabase
    .from("meymultiverse_memberships")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .eq("accepted", true)
    .maybeSingle();
  return (data?.role as MemberRole | undefined) ?? null;
}

export function roleAtLeast(role: MemberRole | null, min: MemberRole): boolean {
  return role != null && ROLE_RANK[role] >= ROLE_RANK[min];
}

export function jsonError(status: number, error: string, extra: Record<string, unknown> = {}) {
  return Response.json({ error, ...extra }, { status });
}

/** Append an activity row (service client; best-effort, never blocks the write). */
export async function logActivity(
  workspaceId: string,
  actor: User,
  verb: string,
  entity = "",
): Promise<void> {
  try {
    const service = createServiceSupabaseClient();
    await service.from("meymultiverse_activity").insert({
      workspace_id: workspaceId,
      actor_id: actor.id,
      actor_email: actor.email ?? "",
      verb,
      entity: entity.slice(0, 200),
    });
  } catch {
    /* activity is a feed, not the record — a failed log never fails a write */
  }
}

export function serviceClient(): SupabaseClient {
  return createServiceSupabaseClient();
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const intOrNull = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};

/** Whitelist columns per synced store — clients can never stamp extra fields. */
export function sanitizeRow(store: string, row: Record<string, unknown>): Record<string, unknown> | null {
  const id = typeof row.id === "string" && row.id ? row.id : null;
  const ws = typeof row.workspace_id === "string" && row.workspace_id ? row.workspace_id : null;
  if (!id || !ws) return null;
  const base: Record<string, unknown> = { id, workspace_id: ws };
  switch (store) {
    case "entries": {
      const kind = str(row.kind, 20);
      if (!["character", "place", "faction", "artefact", "event", "org"].includes(kind)) return null;
      const title = str(row.title, 120).trim();
      if (!title) return null;
      return { ...base, kind, title, body: str(row.body, 20000), status: str(row.status, 120) };
    }
    case "characters":
      return {
        ...base,
        entry_id: str(row.entry_id, 80),
        alias: str(row.alias, 120),
        status_flag: str(row.status_flag, 80) || "active",
        died_era: intOrNull(row.died_era),
        died_month: intOrNull(row.died_month),
        died_day: intOrNull(row.died_day),
        notes: str(row.notes, 4000),
        finished: row.finished === true,
      };
    case "powers": {
      const name = str(row.name, 80).trim();
      if (!name) return null;
      return { ...base, name, description: str(row.description, 4000), provenance: str(row.provenance, 4000), tiers: row.tiers };
    }
    case "grants": {
      const tier = intOrNull(row.tier_index);
      if (tier == null || tier < 0) return null;
      return { ...base, character_id: str(row.character_id, 80), power_id: str(row.power_id, 80), tier_index: tier };
    }
    case "relationships":
      return {
        ...base,
        from_entry_id: row.from_entry_id ? str(row.from_entry_id, 80) : null,
        to_entry_id: row.to_entry_id ? str(row.to_entry_id, 80) : null,
        label: str(row.label, 60).trim() || "linked to",
      };
    case "planes": {
      const name = str(row.name, 80).trim();
      if (!name) return null;
      return { ...base, name };
    }
    case "places":
      return { ...base, entry_id: str(row.entry_id, 80), plane_id: row.plane_id ? str(row.plane_id, 80) : null };
    case "calendar":
      return { ...base, config: sanitizeCalendarConfig(row.config) };
    case "events": {
      const day = intOrNull(row.day);
      if (day == null || day < 1) return null;
      return {
        ...base,
        entry_id: str(row.entry_id, 80),
        era_index: Math.max(0, intOrNull(row.era_index) ?? 0),
        month_index: Math.max(0, intOrNull(row.month_index) ?? 0),
        day,
        actor_entry_id: row.actor_entry_id ? str(row.actor_entry_id, 80) : null,
        place_entry_id: row.place_entry_id ? str(row.place_entry_id, 80) : null,
        depends_on_event_id: row.depends_on_event_id ? str(row.depends_on_event_id, 80) : null,
      };
    }
    case "issues": {
      const title = str(row.title, 120).trim();
      if (!title) return null;
      const spine = Array.isArray(row.spine)
        ? row.spine.filter((s): s is string => typeof s === "string").slice(0, 200)
        : [];
      return { ...base, title, spine };
    }
    default:
      return null;
  }
}

/** Calendar config is user-shaped; clamp it to eras/months/day only. */
function sanitizeCalendarConfig(input: unknown): Record<string, unknown> {
  const fallback = { eras: [], today: { era: 0, month: 0, day: 1 } };
  if (!input || typeof input !== "object") return fallback;
  const rec = input as Record<string, unknown>;
  const erasRaw = Array.isArray(rec.eras) ? rec.eras : [];
  const eras = erasRaw.slice(0, 24).map((e) => {
    const er = (e ?? {}) as Record<string, unknown>;
    const monthsRaw = Array.isArray(er.months) ? er.months : [];
    return {
      name: str(er.name, 60),
      months: monthsRaw.slice(0, 24).map((m) => {
        const mr = (m ?? {}) as Record<string, unknown>;
        const days = Number(mr.days);
        return { name: str(mr.name, 60), days: Number.isFinite(days) ? Math.min(366, Math.max(1, Math.trunc(days))) : 30 };
      }),
    };
  });
  const t = (rec.today ?? {}) as Record<string, unknown>;
  return {
    eras,
    today: {
      era: Math.max(0, intOrNull(t.era) ?? 0),
      month: Math.max(0, intOrNull(t.month) ?? 0),
      day: Math.max(1, intOrNull(t.day) ?? 1),
    },
  };
}
