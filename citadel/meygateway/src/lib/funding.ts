/**
 * One PayPal destination for the whole campaign. The item name is the only
 * tracking key: it carries the enterprise (or "Gaming PC") into the payment.
 * No amount is set, so the donor chooses their own contribution.
 */
export const PAYPAL_EMAIL = "willmeyburgh@gmail.com";

export function paypalHref(itemName: string): string {
  const url = new URL("https://www.paypal.com/cgi-bin/webscr");
  url.searchParams.set("cmd", "_donations");
  url.searchParams.set("business", PAYPAL_EMAIL);
  url.searchParams.set("item_name", itemName);
  url.searchParams.set("currency_code", "USD");
  url.searchParams.set("no_shipping", "1");
  url.searchParams.set("no_note", "0");
  url.searchParams.set("cn", "Enterprise / item");
  return url.toString();
}
