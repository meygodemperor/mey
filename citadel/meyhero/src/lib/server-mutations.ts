import { mintedPoints } from "./rank";
import { svc } from "./session";
import type { ProfileRow } from "./types";

/**
 * MeyHero mutation helpers for route handlers.
 *
 * Verification rule (the heart of the app): a deed flips pending→verified
 * ONLY when distinct-neighbour attestations reach its quorum, and exactly
 * one ledger mint lands at that moment. Flip + mint are ATOMIC — one
 * Postgres function (`meyhero_verify_deed`, migration …120011) in one
 * transaction, so a failure can never leave a verified deed unminted.
 * The mint-once partial unique index (deed_id where kind='mint') is the
 * backstop; replaying quorum is idempotent (verified, minted=0).
 * Points still compute HERE (mintedPoints / lib/rank.ts is the one home
 * for the path boost); the RPC re-checks quorum + status under a lock.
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
 * If attestations now meet quorum, verify + mint atomically via the
 * `meyhero_verify_deed` RPC (row-locked quorum/status re-check, flip +
 * mint in one transaction). Called after every attest; safe to replay
 * at any point — the RPC returns the settled state with minted=0, and
 * repairs a legacy verified-but-unminted deed by minting on replay.
 * There is deliberately NO two-step fallback: if the RPC errors, the
 * deed stays pending and retryable instead of verified-but-unminted.
 */
export async function verifyIfQuorum(deedId: string): Promise<VerifyResult> {
  const admin = svc();
  const { data: deed } = await admin
    .from("meyhero_deeds")
    .select("id, author_id, title, tags, hp_proposed, quorum, status")
    .eq("id", deedId)
    .maybeSingle();
  if (!deed || deed.status === "rejected") {
    return { verified: false, minted: 0 };
  }

  const { data: author } = await admin
    .from("meyhero_profiles")
    .select("path")
    .eq("id", deed.author_id)
    .maybeSingle();
  const path = (author?.path ?? "Guardian") as ProfileRow["path"];
  const points = mintedPoints(path, deed.tags ?? [], deed.hp_proposed);
  const note =
    points === deed.hp_proposed
      ? `Verified deed: ${deed.title}`
      : `Verified deed: ${deed.title} (${deed.hp_proposed} HP + path boost)`;

  const { data, error } = await admin.rpc("meyhero_verify_deed", {
    p_deed_id: deed.id,
    p_points: points,
    p_note: note,
  });
  if (error) {
    console.error("meyhero atomic verify failed", error.message);
    return { verified: deed.status === "verified", minted: 0 };
  }
  const row = (Array.isArray(data) ? data[0] : data) as
    | { verified?: boolean; minted?: number; deed_status?: string }
    | null
    | undefined;
  const verified = row?.verified ?? deed.status === "verified";
  const minted = row?.minted ?? 0;
  if (minted > 0) {
    await notify(
      deed.author_id,
      "deed-verified",
      `Verified: “${deed.title}” — ${minted} Hero Points minted at quorum.`,
      "/archive",
    );
  }
  return { verified, minted };
}
