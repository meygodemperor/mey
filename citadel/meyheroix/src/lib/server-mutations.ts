import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { HeroRow, LedgerKind } from "./types";

/**
 * Mutation helpers for route handlers. The session client identifies the
 * signed-in user; the service client (kit's sanctioned server pipe) then
 * performs the write, because ledger mints/notifications cross hero
 * boundaries. Integrity lives here + UNIQUE constraints in the schema:
 * a double-sent op can never double-mint.
 *
 * Ledger rules: rows are minted on the action and retracted only when the
 * action itself is toggled off (reaction/objective removed). No client can
 * insert/update/delete ledger rows directly (RLS has no such pathway);
 * Impact Score is always SUM(points) over what remains.
 */

export type ServiceClient = SupabaseClient;

export function svc(): ServiceClient {
  return createServiceSupabaseClient();
}

export async function sessionHero(): Promise<{ userId: string; hero: HeroRow } | null> {
  const session = await createServerSupabaseClient();
  const { data } = await session.auth.getUser();
  if (!data.user) return null;
  const hero = await heroByUserId(data.user.id);
  if (!hero) return null;
  return { userId: data.user.id, hero };
}

export async function heroByUserId(userId: string): Promise<HeroRow | null> {
  const { data } = await svc()
    .from("meyheroix_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  return (data as HeroRow | null) ?? null;
}

export async function mint(
  heroId: string,
  kind: LedgerKind,
  points: number,
  refType: string,
  refId: string | null,
  actorId: string | null,
  note: string,
): Promise<void> {
  if (points === 0) return;
  // Idempotent: the (hero, kind, ref, actor) unique indexes swallow a retry.
  const { error } = await svc().from("meyheroix_impact_ledger").insert({
    hero_id: heroId,
    kind,
    points,
    ref_type: refType,
    ref_id: refId,
    actor_id: actorId,
    note,
  });
  if (error && error.code !== "23505") {
    console.error("meyheroix ledger mint failed", error.message);
  }
}

export async function retractMint(
  heroId: string,
  kind: LedgerKind,
  refType: string,
  refId: string,
  actorId: string | null,
): Promise<void> {
  let q = svc()
    .from("meyheroix_impact_ledger")
    .delete()
    .eq("hero_id", heroId)
    .eq("kind", kind)
    .eq("ref_type", refType)
    .eq("ref_id", refId);
  q = actorId ? q.eq("actor_id", actorId) : q.is("actor_id", null);
  await q;
}

export async function notify(
  heroId: string,
  kind: string,
  title: string,
  body: string,
  refType = "",
  refId: string | null = null,
): Promise<void> {
  await svc().from("meyheroix_notifications").insert({
    hero_id: heroId,
    kind,
    title,
    body,
    ref_type: refType,
    ref_id: refId,
  });
}
