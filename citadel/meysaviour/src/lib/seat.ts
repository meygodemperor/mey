/**
 * Server-side seat resolution for route handlers. The caller's session
 * client keeps RLS in force on every query; role checks here give clean
 * 401/403s before the database policy has to (the policy is the backstop,
 * e.g. coordinator-gated donation inserts).
 */
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import type { Profile, SeatRole } from "./board-types";

export interface SeatCtx {
  client: SupabaseClient;
  user: User;
  profile: Profile;
}

export async function getSeat(): Promise<SeatCtx | null> {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await client
    .from("meysaviour_profiles")
    .select("user_id,role,display_name,home_base,team_id")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!profile) return null;
  return { client, user: data.user, profile: profile as Profile };
}

export function seatError(text: string, status: number): Response {
  return Response.json({ error: text }, { status });
}

/** Resolve a seat with an optional role gate. Returns ctx or an error Response. */
export async function requireSeat(
  roles?: SeatRole[],
): Promise<{ ctx: SeatCtx } | { error: Response }> {
  const ctx = await getSeat();
  if (!ctx) return { error: seatError("not signed in", 401) };
  if (roles && roles.length && !roles.includes(ctx.profile.role)) {
    return { error: seatError("this seat cannot do that", 403) };
  }
  return { ctx };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

export function asString(v: unknown, max = 2000): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

export function asInt(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

/** Rand amount ("1234.50" or a number) → integer cents, or null when invalid. */
export function parseRandToCents(v: unknown): number | null {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[\s,]/g, ""));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}
