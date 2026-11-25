/** VAT-inclusive formatting. Pass locale/currency per brand; default ZAR. */
export function formatPrice(
  cents: number,
  opts: { locale?: string; currency?: string } = {},
): string {
  const { locale = "en-ZA", currency = "ZAR" } = opts;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

export const VAT_RATE_ZA = 0.15;
export function vatIncluded(centsExVat: number, rate = VAT_RATE_ZA): number {
  return Math.round(centsExVat * (1 + rate));
}
