import "server-only";

/**
 * Frankfurter v1 — verified live 2026-12-11:
 *   GET https://api.frankfurter.dev/v1/latest?from=USD&to=EUR,ZAR,GBP
 *   → { "amount": 1.0, "base": "USD", "date": "2026-12-11",
 *       "rates": { "EUR": 0.92421, "GBP": 0.77177, "ZAR": 17.473 } }
 * (v2 404s; v1 is the live shape — never guess this URL.)
 * Fail-soft: any error returns null and the capture proceeds without a
 * rate snapshot.
 */
export interface FxSnapshot {
  base: string;
  quote: string;
  rate: number;
  amount: number;
  asOf: string;
}

export async function fetchFxSnapshot(currency: string, amountCents: number): Promise<FxSnapshot | null> {
  const quote = (currency || "USD").toUpperCase();
  const major = amountCents / 100;
  if (quote === "USD") {
    return { base: "USD", quote, rate: 1, amount: major, asOf: new Date().toISOString().slice(0, 10) };
  }
  try {
    const res = await fetch(
      `https://api.frankfurter.dev/v1/latest?from=USD&to=${encodeURIComponent(quote)}`,
      { signal: AbortSignal.timeout(3330), cache: "no-store" },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { base?: string; date?: string; rates?: Record<string, number> };
    const rate = data.rates?.[quote];
    if (typeof rate !== "number" || !Number.isFinite(rate)) return null;
    return {
      base: data.base ?? "USD",
      quote,
      rate,
      amount: Math.round(major * rate * 100) / 100,
      asOf: data.date ?? new Date().toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}
