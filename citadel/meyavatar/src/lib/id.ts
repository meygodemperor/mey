/**
 * Random IDs without requiring a secure context: `crypto.randomUUID`
 * only exists in secure contexts (https/localhost), so on plain-HTTP
 * LAN addresses (phones on the dev network) saving must fall back to a
 * generated UUIDv4-shaped id from getRandomValues (or Math.random).
 */

let fallbackCounter = 0;

export function randomUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    fallbackCounter += 1;
    bytes[14] = (bytes[14] + fallbackCounter) & 0xff;
    bytes[15] = (bytes[15] + fallbackCounter * 31) & 0xff;
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-4${hex.slice(7, 9).join("")}-${hex.slice(9, 11).join("")}-${hex.slice(11, 16).join("")}`;
}
