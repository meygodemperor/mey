import { CheckoutPaymentIntent, Client, Environment, OrdersController } from "@paypal/paypal-server-sdk";

const client = new Client({
  clientCredentialsAuthCredentials: {
    oAuthClientId: process.env.PAYPAL_CLIENT_ID ?? process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ?? "",
    oAuthClientSecret: process.env.PAYPAL_CLIENT_SECRET ?? "",
  },
  environment:
    (process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT ?? "sandbox") === "production"
      ? Environment.Production
      : Environment.Sandbox,
});

const orders = new OrdersController(client);

const ALLOWLIST = new Set(["jedi-master-keagon"]);

export async function createPayPalOrder(amount: string, currency: string, campaignId: string) {
  if (!ALLOWLIST.has(campaignId)) throw new Error("unknown campaign");
  // Amounts are donor-typed; clamp to sane bounds server-side. Never trust more.
  const value = Math.max(1, Math.min(10000, Math.round(Number(amount) || 0)));
  if (!Number.isFinite(value)) throw new Error("bad amount");
  const order = await orders.createOrder({
    body: {
      intent: CheckoutPaymentIntent.Capture,
      purchaseUnits: [
        {
          amount: { currencyCode: currency || "USD", value: value.toFixed(2) },
          customId: campaignId,
          description: `Survey fund: ${campaignId}`,
        },
      ],
    },
  });
  const id = (order.result as { id?: string })?.id;
  if (!id) throw new Error("order failed");
  return { orderId: id };
}

export async function capturePayPalOrder(orderId: string) {
  const cap = await orders.captureOrder({ id: orderId });
  const result = cap.result as {
    status?: string;
    purchaseUnits?: {
      payments?: { captures?: { id?: string; amount?: { value?: string; currencyCode?: string } }[] };
    }[];
  };
  const capture = result.purchaseUnits?.[0]?.payments?.captures?.[0];
  return {
    status: result.status ?? "UNKNOWN",
    captureId: capture?.id,
    amount: Number(capture?.amount?.value ?? 0),
    currency: capture?.amount?.currencyCode ?? "USD",
  };
}
