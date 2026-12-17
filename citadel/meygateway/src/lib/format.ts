/** Client-safe formatters. Never hand-roll grouped numbers with a named
 * locale — slim Node ICU throws on named locales; en-US is always present. */

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatUSD(value: number): string {
  return USD.format(value);
}
