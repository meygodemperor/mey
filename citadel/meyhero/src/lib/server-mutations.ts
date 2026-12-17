import { mintedPoints } from "./rank";
import { svc } from "./session";
import type { ProfileRow } from "./types";

/**
 * MeyHero mutation helpers for route handlers.
 *
 * Verification rule (the heart of the app): a deed flips pending→verified
 * ONLY when distinct-neighbour attestations reach its quorum, and exactly
 * one ledger mint lands at that moment. The mint-once partial unique index
 * (deed_id where kind='mint') makes a replayed quorum harmless — the
 * second insert violates and is swallowed as already-minted.
 */

export async function notify(
  heroId: string,
  kind: string,
  text: string,
  href = "",
  actorId: string | null = null,
): Promise<void> {
  await svc().from("meyhero_notifications").insert({
    hero_id: heroId,
    kind,
    text,
    href,
    actor_id: actorId,
  });
}

export interface VerifyResult {
  verified: boolean;
  minted: number;
}

/**
 * If attestations now meet quorum, verify + mint. Called after every
 * attest; safe to replay (status guard + mint-once index).
 */
export async function verifyIfQuorum(deedId: string): Promise<VerifyResult> {
  const admin = svc();
  const { data: deed } = await admin
    .from("meyhero_deeds")
    .select("id, author_id, title, tags, hp_proposed, quorum, status")
    .eq("id", deedId)
    .maybeSingle();
  if (!deed || deed.status !== "pending") {
    return { verified: deed?.status === "verified", minted: 0 };
  }
  const { count } = await admin
    .from("meyhero_attestations")
    .select("id", { count: "exact", head: true })
    .eq("deed_id", deedId);
  if ((count ?? 0) < deed.quorum) return { verified: false, minted: 0 };

  const { data: author } = await admin
    .from("meyhero_profiles")
    .select("path")
    .eq("id", deed.author_id)
    .maybeSingle();
  const path = (author?.path ?? "Guardian") as ProfileRow["path"];
  const points = mintedPoints(path, deed.tags ?? [], deed.hp_proposed);

  // Stamp verified first (service client — the attestor's RLS would no-op
  // another hero's deed), then mint once.
  const { data: flipped } = await admin
    .from("meyhero_deeds")
    .update({ status: "verified", verified_at: new Date().toISOString() })
    .eq("id", deedId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (!flipped) return { verified: true, minted: 0 }; // lost the race; already verified

  const { error } = await admin.from("meyhero_ledger").insert({
    hero_id: deed.author_id,
    deed_id: deedId,
    kind: "mint",
    points,
    note:
      points === deed.hp_proposed
        ? `Verified deed: ${deed.title}`
        : `Verified deed: ${deed.title} (${deed.hp_proposed} HP + path boost)`,
  });
  if (error && error.code !== "23505") {
    console.error("meyhero ledger mint failed", error.message);
  }
  const minted = error ? 0 : points;
  if (minted > 0) {
    await notify(
      deed.author_id,
      "deed-verified",
      `Verified: “${deed.title}” — ${points} Hero Points minted at quorum.`,
      "/archive",
    );
  }
  return { verified: true, minted };
}
