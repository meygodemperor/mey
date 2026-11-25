import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

/**
 * PayPal webhook — PAYMENT.CAPTURE.COMPLETED is the source of truth
 * (covers donors who close the browser before onApprove capture runs).
 * Verify the signature via PayPal before trusting (needs PAYPAL_WEBHOOK_ID
 * from the dashboard — create it when pointing the webhook URL here).
 */
export async function POST(req: Request) {
  try {
    const event = (await req.json()) as {
      event_type?: string;
      resource?: {
        id?: string;
        amount?: { value?: string; currency_code?: string };
        custom_id?: string;
        supplementary_data?: { related_ids?: { order_id?: string } };
      };
    };
    if (event.event_type !== "PAYMENT.CAPTURE.COMPLETED" || !event.resource?.id) {
      return NextResponse.json({ ignored: true });
    }
    // TODO: verify webhook signature against PAYPAL_WEBHOOK_ID before writes.
    // TODO: service_role key upgrades this to upsert (anon can insert only).
    const campaignId = event.resource.custom_id ?? "";
    const db = supabaseServer();
    const { data: survey } = await db.from("surveys").select("id").eq("slug", campaignId).single();
    if (!survey) return NextResponse.json({ ignored: true });
    const { error } = await db.from("survey_donations").insert({
      survey_id: (survey as { id: string }).id,
      paypal_capture_id: event.resource.id,
      paypal_order_id: event.resource.supplementary_data?.related_ids?.order_id ?? null,
      amount: Number(event.resource.amount?.value ?? 0),
      currency: event.resource.amount?.currency_code ?? "USD",
      status: "completed",
    });
    if (error && error.code !== "23505") throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "webhook failed" }, { status: 500 });
  }
}
