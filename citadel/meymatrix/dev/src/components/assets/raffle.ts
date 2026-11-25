/** Client-side raffle code generator — `<FULLCULTNAME>-<7 digits>`, e.g.
 * `MEYILLUMINATI-4820193`. Real, backend-issued codes are a later step; this
 * mints a printable-looking code for the flyer. */
export function generateRaffleCode(cultName: string): string {
  const key = cultName.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const buf = new Uint32Array(1);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(buf);
  } else {
    buf[0] = Math.floor(Math.random() * 0xffffffff);
  }
  const digits = String(buf[0] % 10_000_000).padStart(7, "0");
  return `${key}-${digits}`;
}

/** Placeholder shown before the code is minted on the client. */
export function raffleCodePlaceholder(cultName: string): string {
  return `${cultName.toUpperCase().replace(/[^A-Z0-9]/g, "")}-·······`;
}
