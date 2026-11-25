"use server";

import { revalidatePath } from "next/cache";
import { createMeyServerClient } from "@meygod/auth/server";
import {
  entryToRow,
  hasAnyLight,
  rowToTrialEntry,
  sealValues,
  type TrialEntry,
} from "@meygod/core";

export interface ActionResult {
  error: string | null;
}

export interface LoadedDay {
  entry: TrialEntry | null;
  history: TrialEntry[];
}

/** Today's entry (or null when anonymous) plus sealed history. */
export async function loadDay(date: string): Promise<LoadedDay> {
  const supabase = await createMeyServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { entry: null, history: [] };

  const [todayRes, historyRes] = await Promise.all([
    supabase
      .from("meygod_trial_entries")
      .select("*")
      .eq("user_id", user.id)
      .eq("date", date)
      .maybeSingle(),
    supabase
      .from("meygod_trial_entries")
      .select("*")
      .eq("user_id", user.id)
      .eq("sealed", true)
      .lt("date", date)
      .order("date", { ascending: false })
      .limit(30),
  ]);

  return {
    entry: todayRes.data ? rowToTrialEntry(todayRes.data) : null,
    history: (historyRes.data ?? []).map(rowToTrialEntry),
  };
}

/**
 * Persist the whole day. Called after every mark, note, abyss, and cast
 * change — optimistic on the client, authoritative here. Sealed days are
 * frozen by a database trigger, so seal fields are never written from here.
 */
export async function saveToday(entry: TrialEntry): Promise<ActionResult> {
  const supabase = await createMeyServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: null };

  const row = entryToRow(entry, user.id);
  const { sealed: _sealed, sealed_at: _sealedAt, ...patch } = row;

  const { error } = await supabase
    .from("meygod_trial_entries")
    .upsert(patch, { onConflict: "user_id,date" });

  return { error: error?.message ?? null };
}

/**
 * Seal the day — Power's action. Freezes the entry and appends the immutable
 * score ledger row in one transaction. Requires at least one light above
 * refusal: a day of pure refusal has nothing to witness.
 */
export async function sealDay(date: string): Promise<ActionResult> {
  const supabase = await createMeyServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "not_signed_in" };

  const { data: row, error: loadError } = await supabase
    .from("meygod_trial_entries")
    .select("*")
    .eq("user_id", user.id)
    .eq("date", date)
    .maybeSingle();

  if (loadError) return { error: loadError.message };
  if (!row) return { error: "Nothing to seal — raise a light first." };

  const entry = rowToTrialEntry(row);
  if (entry.sealed) return { error: "This day is already sealed." };
  if (!hasAnyLight(entry)) {
    return { error: "At least one light must rise above refusal to seal the day." };
  }

  const v = sealValues(entry);
  const { error } = await supabase.rpc("meygod_seal_day", {
    p_date: date,
    p_element_sum: v.elementSum,
    p_sky_rank: v.skyRank,
    p_sky_multiplier: v.skyMultiplier,
    p_abyss_multiplier: v.abyssMultiplier,
    p_power: v.power,
    p_power_rank: v.powerRank,
  });

  if (error) return { error: error.message };

  revalidatePath("/trials");
  return { error: null };
}
