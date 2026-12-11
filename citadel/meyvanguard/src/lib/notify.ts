import { createServiceSupabaseClient } from "@meymatrix/supabase/server";

/**
 * Cross-hero notifications — every meaningful action (endorsement,
 * quorum, squad join/post, report transition, delegation cast,
 * academy completion, RSVP) writes one row via the service client.
 * Notification writes never fail the action that caused them.
 */
export async function notify(
  recipientHeroId: string | null | undefined,
  kind: string,
  subject: string,
  link = "",
  actorHeroId: string | null = null,
): Promise<void> {
  if (!recipientHeroId) return;
  if (actorHeroId && actorHeroId === recipientHeroId && kind !== "act-verified" && kind !== "certificate") return;
  try {
    const admin = createServiceSupabaseClient();
    await admin.from("meyvanguard_notifications").insert({
      recipient_hero_id: recipientHeroId,
      actor_hero_id: actorHeroId,
      kind,
      subject: subject.slice(0, 300),
      link,
    });
  } catch {
    /* the action already landed; a missed bell never rolls it back */
  }
}
