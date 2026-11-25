import { NextResponse } from "next/server";
import { capturePayPalOrder } from "@/lib/paypal/orders";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const { orderId, campaignId, guest } = (await req.json()) as {
      orderId?: string;
      campaignId?: string;
      guest?: string;
    };
    if (!orderId || !campaignId) return NextResponse.json({ error: "missing fields" }, { status: 400 });
    const cap = await capturePayPalOrder(orderId);
    if (cap.status !== "COMPLETED" || !cap.captureId) {
      return NextResponse.json({ status: cap.status, amount: 0, currency: cap.currency });
    }
    const db = supabaseServer();
    const { data: survey } = await db.from("surveys").select("id").eq("slug", campaignId).single();
    let responseId: string | null = null;
    if (survey && guest) {
      const { data: resp } = await db
        .from("survey_responses")
        .select("id")
        .eq("survey_id", (survey as { id: string }).id)
        .eq("guest_key", guest)
        .single();
      responseId = (resp as { id: string } | null)?.id ?? null;
    }
    if (survey) {
      // Anon may INSERT but not UPDATE donations: insert, and on
      // duplicate-order conflict read back the existing row (idempotent).
      const { error } = await db.from("survey_donations").insert({
        survey_id: (survey as { id: string }).id,
        response_id: responseId,
        paypal_order_id: orderId,
        paypal_capture_id: cap.captureId,
        amount: cap.amount,
        currency: cap.currency,
        donor_name: guest ?? null,
        status: "completed",
      });
      if (error && error.code !== "23505") throw new Error(error.message);
    }
    return NextResponse.json({ status: "COMPLETED", amount: cap.amount, currency: cap.currency, captureId: cap.captureId });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "capture failed" }, { status: 500 });
  }
}
