export const RARITIES = [
  { tier: 1, name: "Common", color: "#9d9d9d", cssVar: "rarity-common" },
  { tier: 2, name: "Uncommon", color: "#1eff00", cssVar: "rarity-uncommon" },
  { tier: 3, name: "Rare", color: "#0070dd", cssVar: "rarity-rare" },
  { tier: 4, name: "Epic", color: "#a335ee", cssVar: "rarity-epic" },
  { tier: 5, name: "Mythic", color: "#ff8000", cssVar: "rarity-mythic" },
] as const;

export type RarityTier = (typeof RARITIES)[number]["tier"];

export function getRarity(tier: RarityTier) {
  return RARITIES.find((r) => r.tier === tier) ?? RARITIES[0];
}

export function rarityBorder(tier: RarityTier) {
  return `border-${getRarity(tier).cssVar}`;
}

export function formatItemLevel(ilvl: number) {
  return `iLvl ${ilvl}`;
}

export const TIER_STAT_RANGES: Record<RarityTier, { min: number; max: number; prefix: number; suffix: number; effectSlots: number }> = {
  1: { min: 1, max: 2, prefix: 1, suffix: 0, effectSlots: 0 },
  2: { min: 3, max: 4, prefix: 1, suffix: 1, effectSlots: 1 },
  3: { min: 5, max: 6, prefix: 2, suffix: 1, effectSlots: 1 },
  4: { min: 7, max: 8, prefix: 2, suffix: 2, effectSlots: 2 },
  5: { min: 9, max: 12, prefix: 3, suffix: 2, effectSlots: 3 },
};
