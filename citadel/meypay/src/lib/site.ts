/**
 * SITE — canonical names and URLs. One place so metadata, the manifest and
 * the PWA config never disagree.
 */
export const SITE = {
  name: "MeyPay",
  url: "https://meypay.meyempire.com",
  title: "MeyPay",
  tagline: "The payment orchestrator for the Mey ecosystem.",
  description:
    "MeyPay routes simulated payments through signed webhooks into a double-entry ledger — idempotent checkouts, captures with retry, fee-split payouts, disputes and settlement reconciliation. No real money moves.",
  locale: "en_ZA",
} as const;

export const NAV = [
  { href: "/", label: "Console" },
  { href: "/payments", label: "Payments" },
  { href: "/checkout", label: "Checkout simulator" },
  { href: "/webhooks", label: "Webhooks" },
  { href: "/payouts", label: "Payouts" },
  { href: "/disputes", label: "Disputes" },
  { href: "/reconciliation", label: "Reconciliation" },
  { href: "/settings", label: "Settings" },
] as const;
