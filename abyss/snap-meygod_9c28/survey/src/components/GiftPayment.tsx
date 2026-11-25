"use client";

import { useState } from "react";
import { PayPalProvider } from "@paypal/react-paypal-js/sdk-v6";
import { DonateButton } from "@meygod/core/survey-paypal";

const PRESETS = ["100", "250", "500"];

/** GiftPayment — presets + PayPal, no totals. Lives in the wizard's gift
 * step via stepExtras. Always optional: the host never gates Continue on it. */
export function GiftPayment({
  campaignId,
  currency,
  guest,
}: {
  campaignId: string;
  currency: string;
  guest?: string;
}) {
  const [amount, setAmount] = useState("250");
  const [custom, setCustom] = useState("");
  const [thanks, setThanks] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ?? "";
  const env = (process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT ?? "sandbox") as "sandbox" | "production";
  const picked = custom || amount;

  const createOrder = async (input: { amount: string; currency: string; campaignId: string }) => {
    const res = await fetch("/api/donations/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { orderId?: string; error?: string };
    if (!res.ok || !data.orderId) throw new Error(data.error ?? "order failed");
    return { orderId: data.orderId };
  };

  const captureOrder = async (orderId: string) => {
    const res = await fetch("/api/donations/capture", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, campaignId, guest }),
    });
    const data = (await res.json()) as { status?: string; amount?: number; currency?: string; error?: string };
    if (!res.ok) throw new Error(data.error ?? "capture failed");
    return {
      orderId,
      amount: data.amount ?? 0,
      currency: data.currency ?? currency,
      status: (data.status === "COMPLETED" ? "COMPLETED" : "FAILED") as "COMPLETED" | "FAILED",
    };
  };

  return (
    <div className="rounded-xl border border-line bg-black/20 p-5">
      <p className="block text-[10px] uppercase tracking-[0.3em] text-text-muted mb-3">
        Give into the pool — or skip freely
      </p>
      {thanks && <p className="text-center text-sm text-accent mb-3">Blessed — the fund grows.</p>}
      {clientId ? (
        <PayPalProvider clientId={clientId} environment={env} components={["paypal-payments"]} pageType="checkout">
          <div className="flex flex-wrap justify-center gap-2 mb-4">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => { setAmount(p); setCustom(""); }}
                className={`rounded-full border px-4 py-2 text-sm tabular-nums cursor-pointer transition-colors ${picked === p ? "border-accent bg-accent/15 text-text" : "border-line text-text-muted hover:text-text"}`}
              >
                R{p}
              </button>
            ))}
            <input
              value={custom}
              onChange={(e) => setCustom(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="Other"
              inputMode="numeric"
              aria-label="Custom amount in rand"
              className="w-24 rounded-full border border-line bg-black/40 px-4 py-2 text-sm text-center tabular-nums text-text placeholder:text-text-muted/60 focus:outline-none focus:border-accent"
            />
          </div>
          <DonateButton
            amount={picked || "0"}
            currency="USD"
            campaignId={campaignId}
            createOrder={createOrder}
            captureOrder={captureOrder}
            paypalLink="https://www.paypal.com/paypalme/"
            onSuccess={() => setThanks(true)}
          />
          <p className="text-[11px] text-text-muted text-center mt-3">Charged in USD (PayPal ZA has no ZAR wallet). Displayed in ZAR.</p>
        </PayPalProvider>
      ) : (
        <p className="text-center text-xs text-text-muted">Donations open soon — PayPal is being wired.</p>
      )}
    </div>
  );
}
