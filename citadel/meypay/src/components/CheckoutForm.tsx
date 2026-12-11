"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTag } from "@meymatrix/ui";
import { formatMoney, parseMoneyToCents } from "@/lib/format";
import { STATE_LABEL, TEST_CARDS, type Merchant, type Payment } from "@/lib/types";
import StateTag from "./StateTag";

function freshKey(): string {
  return `idem_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

/**
 * CheckoutForm — the simulator's checkout. The idempotency key is the
 * point: it is shown, editable, and the retry button re-sends the exact
 * same key so the console can prove no second charge is created.
 */
export default function CheckoutForm({ merchants }: { merchants: Merchant[] }) {
  const router = useRouter();
  const [merchantId, setMerchantId] = useState(merchants[0]?.id ?? "");
  const [amount, setAmount] = useState("129.00");
  const [currency, setCurrency] = useState(merchants[0]?.currency ?? "USD");
  const [description, setDescription] = useState("MeyVanguard response field kit");
  const [cardKey, setCardKey] = useState("approve");
  const [idemKey, setIdemKey] = useState(() => freshKey());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ payment: Payment; replay: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const merchant = useMemo(() => merchants.find((m) => m.id === merchantId), [merchants, merchantId]);
  const cents = parseMoneyToCents(amount);
  const card = TEST_CARDS.find((c) => c.key === cardKey) ?? TEST_CARDS[0];

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount_cents: cents,
          currency,
          idempotency_key: idemKey,
          card_key: cardKey,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Checkout failed.");
      setResult({ payment: data.payment as Payment, replay: data.idempotent_replay === true });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
      <MeyCard className="p-5 sm:p-6">
        <div className="grid gap-5">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="mp-merchant">Merchant</MeyLabel>
              <MeySelect
                id="mp-merchant"
                value={merchantId}
                onChange={(e) => {
                  setMerchantId(e.target.value);
                  const m = merchants.find((x) => x.id === e.target.value);
                  if (m) setCurrency(m.currency);
                }}
              >
                {merchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.currency})
                  </option>
                ))}
              </MeySelect>
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="mp-currency">Currency</MeyLabel>
              <MeySelect id="mp-currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="USD">USD — US dollar</option>
                <option value="ZAR">ZAR — South African rand</option>
                <option value="EUR">EUR — euro</option>
                <option value="GBP">GBP — pound sterling</option>
              </MeySelect>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="mp-amount">Amount ({currency})</MeyLabel>
              <MeyInput
                id="mp-amount"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="font-mono"
              />
              <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                = {cents !== null ? formatMoney(cents, currency) : "—"} · {cents !== null ? `${cents} minor units` : ""}
              </p>
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="mp-desc">Description</MeyLabel>
              <MeyInput id="mp-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>

          <fieldset className="grid gap-2">
            <legend className="font-mono text-[0.72rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              Test card — scripts the outcome
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {TEST_CARDS.map((c) => {
                const selected = c.key === cardKey;
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setCardKey(c.key)}
                    aria-pressed={selected}
                    className="border p-3 text-left transition"
                    style={{
                      borderColor: selected ? "var(--mey-accent)" : "var(--mey-line)",
                      background: selected ? "color-mix(in srgb, var(--mey-accent) 12%, var(--mey-surface))" : "var(--mey-surface)",
                      borderRadius: 4,
                    }}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-sm font-bold">{c.brand} ···· {c.last4}</span>
                      <MeyTag variant={selected ? "default" : "outline"}>{c.outcome}</MeyTag>
                    </span>
                    <span className="mt-1 block font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>{c.number}</span>
                    <span className="mt-1 block text-xs" style={{ color: "var(--mey-text-muted)" }}>{c.blurb}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-1.5">
            <MeyLabel htmlFor="mp-idem">Idempotency key</MeyLabel>
            <div className="flex gap-2">
              <MeyInput id="mp-idem" value={idemKey} onChange={(e) => setIdemKey(e.target.value)} className="font-mono" />
              <MeyButton type="button" variant="secondary" onClick={() => setIdemKey(freshKey())}>
                New key
              </MeyButton>
            </div>
            <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
              Same key + same merchant returns the same payment — never a second charge. Retry below proves it.
            </p>
          </div>

          {error ? (
            <p className="border p-3 font-mono text-sm" style={{ borderColor: "var(--mey-danger)", color: "var(--mey-danger)" }} role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <MeyButton type="button" size="lg" disabled={busy || cents === null} onClick={submit}>
              {busy ? "Authorizing…" : result ? "Charge again (new attempt)" : "Create payment intent"}
            </MeyButton>
            {result ? (
              <MeyButton type="button" variant="outline" size="lg" disabled={busy} onClick={submit}>
                Retry with same key
              </MeyButton>
            ) : null}
          </div>
          {merchant ? (
            <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
              {merchant.name} · platform fee {(merchant.fee_bps / 100).toFixed(2)}% · card script: {card.outcome}
            </p>
          ) : null}
        </div>
      </MeyCard>

      <div className="grid content-start gap-6">
        <MeyCard className="p-5">
          <h2 className="font-mono text-[0.72rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            What the simulator does
          </h2>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            <li>Checkout inserts a payment intent under your idempotency key.</li>
            <li>The test card scripts the authorization outcome.</li>
            <li>The simulator signs a webhook (HMAC, demo secret) and delivers it — twice, when duplicates are on.</li>
            <li>The engine dedupes by event id, checks the state edge, and writes balanced ledger pairs.</li>
            <li>Capture, settle and payout continue from the payment page.</li>
          </ol>
        </MeyCard>

        {result ? (
          <MeyCard className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-xl font-semibold">Payment {result.payment.id.slice(0, 8)}…</h2>
              <StateTag state={result.payment.state} />
            </div>
            {result.replay ? (
              <p className="mt-3 border p-3 font-mono text-sm" style={{ borderColor: "var(--mey-accent)", background: "color-mix(in srgb, var(--mey-accent) 10%, transparent)" }} role="status">
                Idempotent replay — key <strong>{idemKey}</strong> already existed, so MeyPay returned the same
                payment ({STATE_LABEL[result.payment.state]}) and made no second charge.
              </p>
            ) : (
              <p className="mt-3 font-mono text-sm" style={{ color: "var(--mey-text-muted)" }} role="status">
                Created under key <strong>{idemKey}</strong> — state now {STATE_LABEL[result.payment.state]}.
              </p>
            )}
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-sm">
              <dt style={{ color: "var(--mey-text-muted)" }}>Amount</dt>
              <dd>{formatMoney(result.payment.amount_cents, result.payment.currency)}</dd>
              <dt style={{ color: "var(--mey-text-muted)" }}>Card</dt>
              <dd>{result.payment.card_brand} ···· {result.payment.card_last4}</dd>
              <dt style={{ color: "var(--mey-text-muted)" }}>Captured</dt>
              <dd>{formatMoney(result.payment.captured_cents, result.payment.currency)}</dd>
            </dl>
            <p className="mt-4">
              <Link href={`/payments/${result.payment.id}`} className="font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
                Open the payment timeline →
              </Link>
            </p>
          </MeyCard>
        ) : (
          <MeyCard className="p-5">
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No payment yet in this session. The result panel appears here after the first charge — and again,
              marked as an idempotent replay, after a same-key retry.
            </p>
          </MeyCard>
        )}
      </div>
    </div>
  );
}
