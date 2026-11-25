/**
 * MeyCult brand constants — the enterprise identity.
 *
 * Ported from the abyss obelisk vendor core (`brand.ts` + `product.ts`),
 * renamed to the `Mey`-prefixed law. The game product (Pyramid) and the
 * discontinued merch store (Bazaar) are intentionally dropped: this layer
 * carries the MeyCult enterprise brand only.
 */

export const MEYCULT_NAME = "MeyCult" as const;
export const MEYCULT_FIRST = "Mey" as const;
export const MEYCULT_SECOND = "Cult" as const;
export const MEYCULT_TAGLINE = "Wager & Join" as const;
export const MEYCULT_DESCRIPTION =
  "Where Foresight Becomes Fortune. Gamified prediction market on Base L2." as const;
export const MEYCULT_DOMAIN = "meycult.com" as const;

export const MEYCULT_BRAND = {
  name: "MeyCult",
  first: "Mey",
  second: "Cult",
  tagline: MEYCULT_TAGLINE,
  description: MEYCULT_DESCRIPTION,
  domain: MEYCULT_DOMAIN,
} as const;
