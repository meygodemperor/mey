import type { PokemonCardData } from "@/lib/pokemonApi";

export function mapApiCardToValues(card: PokemonCardData): Record<string, string | number | undefined> {
  const ability = card.abilities?.[0];
  const attack = card.attacks?.[0];
  const weakness = card.weaknesses?.[0];
  const resistance = card.resistances?.[0];

  return {
    pokemon_name: card.name,
    hp: parseInt(card.hp || "0") || 0,
    card_type: card.types?.[0] || "",
    stage: card.subtypes?.find((s) =>
      ["Basic", "Stage 1", "Stage 2", "Mega"].includes(s)
    ) || "Basic",
    evolves_from: card.evolvesFrom || "",
    category: "Pokémon",
    height: "",
    weight: "",
    card_art: card.images?.large || card.images?.small || "",
    ability_name: ability?.name || "",
    ability_text: ability?.text || "",
    attack_name: attack?.name || "",
    attack_damage: attack?.damage || "",
    attack_text: attack?.text || "",
    attack_cost: attack?.cost?.join(", ") || "",
    weakness_type: weakness?.type || "",
    weakness_value: weakness?.value || "",
    resist_type: resistance?.type || "",
    retreat_cost: card.convertedRetreatCost || 0,
    flavor_text: card.flavorText || "",
    artist: card.artist || "",
    set_code: card.set?.id?.toUpperCase() || "",
    set_number: card.number || "",
    rarity: card.rarity || "",
    regulation_mark: card.regulationMark || "",
  };
}
