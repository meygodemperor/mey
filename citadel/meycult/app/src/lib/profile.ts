"use client";

import { getMeyBrowserClient } from "@meygod/auth";

export interface MeycultProfile {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  joined_cult: string | null;
  bonus_coin_amount: number;
  bonus_packs: number;
  bonus_granted: boolean;
  pwa_bonus: boolean;
}

interface SingleResult {
  data: MeycultProfile | null;
  error: { message: string } | null;
}

/** Minimal typed view of the browser client for our one table. */
interface ProfilesTable {
  select(cols: string): { eq(col: string, val: string): { maybeSingle(): Promise<SingleResult> } };
  update(values: Record<string, unknown>): {
    eq(col: string, val: string): Promise<{ error: { message: string } | null }>;
  };
}

function profiles(): ProfilesTable {
  return (getMeyBrowserClient() as unknown as { from(t: string): ProfilesTable }).from(
    "meycult_profiles",
  );
}

/** Read the signed-in user's MeyCult profile (or null if not created yet). */
export async function getProfile(userId: string): Promise<MeycultProfile | null> {
  const { data } = await profiles().select("*").eq("user_id", userId).maybeSingle();
  return data ?? null;
}

/** Persist the chosen starting cult. */
export async function setJoinedCult(userId: string, cultId: string): Promise<string | null> {
  const { error } = await profiles().update({ joined_cult: cultId }).eq("user_id", userId);
  return error?.message ?? null;
}

/** Record that the player installed the PWA (earns an extra 222 at launch). */
export async function grantPwaBonus(userId: string): Promise<string | null> {
  const { error } = await profiles()
    .update({ pwa_bonus: true, pwa_bonus_at: new Date().toISOString() })
    .eq("user_id", userId);
  return error?.message ?? null;
}
