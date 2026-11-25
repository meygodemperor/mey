import { NextResponse } from "next/server";
import { createPayPalOrder } from "@/lib/paypal/orders";

export async function POST(req: Request) {
  try {
    const { amount, currency, campaignId } = (await req.json()) as {
      amount?: string;
      currency?: string;
      campaignId?: string;
    };
    if (!amount || !campaignId) return NextResponse.json({ error: "missing fields" }, { status: 400 });
    const order = await createPayPalOrder(amount, currency ?? "USD", campaignId);
    return NextResponse.json(order);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "order failed" }, { status: 500 });
  }
}
