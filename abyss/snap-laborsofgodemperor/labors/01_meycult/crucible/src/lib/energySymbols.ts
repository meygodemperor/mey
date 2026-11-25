export const ENERGY_COLORS: Record<string, string> = {
  Grass: "#19A648",
  Fire: "#D8223B",
  Water: "#05A8D9",
  Lightning: "#FCD021",
  Psychic: "#957DAB",
  Fighting: "#B16232",
  Darkness: "#2E7077",
  Metal: "#B8B8D0",
  Colorless: "#D2D0CF",
  Dragon: "#6F35FC",
  Fairy: "#D685AD",
};

export const ENERGY_TOKENS: Record<string, string> = {
  G: "Grass",
  R: "Fire",
  W: "Water",
  L: "Lightning",
  P: "Psychic",
  F: "Fighting",
  D: "Darkness",
  M: "Metal",
  C: "Colorless",
  N: "Dragon",
  Y: "Fairy",
};

const TOKEN_REGEX = /\{([A-Z])\}/g;

export function parseEnergyTokens(text: string): Array<{ type: "text"; value: string } | { type: "energy"; symbol: string; label: string }> {
  const parts: Array<{ type: "text"; value: string } | { type: "energy"; symbol: string; label: string }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = TOKEN_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    const symbol = match[1];
    const label = ENERGY_TOKENS[symbol];
    if (label) {
      parts.push({ type: "energy", symbol, label });
    } else {
      parts.push({ type: "text", value: match[0] });
    }
    lastIndex = TOKEN_REGEX.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push({ type: "text", value: text.slice(lastIndex) });
  }

  return parts;
}

export function energyCostToTokens(cost: string[]): string {
  return cost.map((c) => {
    const entry = Object.entries(ENERGY_TOKENS).find(([, v]) => v === c);
    return entry ? `{${entry[0]}}` : c;
  }).join("");
}

export const TYPE_BG_COLORS: Record<string, string> = {
  Grass: "#19A648",
  Fire: "#D8223B",
  Water: "#05A8D9",
  Lightning: "#FCD021",
  Psychic: "#957DAB",
  Fighting: "#B16232",
  Darkness: "#2E7077",
  Metal: "#B8B8D0",
  Colorless: "#D2D0CF",
  Dragon: "#6F35FC",
  Fairy: "#D685AD",
};

export const TYPE_CSS_GRADIENTS: Record<string, string> = {
  Grass: "linear-gradient(135deg, #1ea64e 0%, #0d8a36 50%, #19A648 100%)",
  Fire: "linear-gradient(135deg, #e82a45 0%, #c42035 50%, #D8223B 100%)",
  Water: "linear-gradient(135deg, #0eb8e8 0%, #0498c5 50%, #05A8D9 100%)",
  Lightning: "linear-gradient(135deg, #fcd540 0%, #e8c015 50%, #FCD021 100%)",
  Psychic: "linear-gradient(135deg, #a58dbb 0%, #856d9b 50%, #957DAB 100%)",
  Fighting: "linear-gradient(135deg, #c07242 0%, #a15222 50%, #B16232 100%)",
  Darkness: "linear-gradient(135deg, #3e8087 0%, #1e6067 50%, #2E7077 100%)",
  Metal: "linear-gradient(135deg, #c8c8e0 0%, #a8a8c0 50%, #B8B8D0 100%)",
  Colorless: "linear-gradient(135deg, #e2e0df 0%, #c2c0bf 50%, #D2D0CF 100%)",
  Dragon: "linear-gradient(135deg, #8f55fc 0%, #5f25ec 50%, #6F35FC 100%)",
  Fairy: "linear-gradient(135deg, #e695bd 0%, #c6759d 50%, #D685AD 100%)",
};
