import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/server/db";
import { handleSignedWebhook, signPayload, type ProviderEvent } from "@/lib/server/engine";

/**
 * POST /api/webhooks/[id]/replay — re-deliver a logged event through the
 * signed front door. If the original was processed, the replay is
 * deduped (visible as a duplicate row); if it was ignored out-of-order
 * and the payment has since moved, the replay lands as `replayed`.
 */
export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = serviceClient();
  const { data: row } = await db.from("meypay_webhook_events").select("*").eq("id", id).maybeSingle();
  if (!row) return NextResponse.json({ error: "Unknown webhook event." }, { status: 404 });
  const raw = JSON.stringify(row.payload as ProviderEvent);
  const { result } = await handleSignedWebhook(db, raw, signPayload(raw), { replay: true });
  return NextResponse.json({ replayed: result.outcome, event_id: row.provider_event_id });
}
