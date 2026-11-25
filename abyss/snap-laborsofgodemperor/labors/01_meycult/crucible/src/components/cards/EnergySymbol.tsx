import { ENERGY_COLORS } from "@/lib/energySymbols";
import { cn } from "@/lib/utils";

interface EnergySymbolProps {
  type: string;
  size?: "normal" | "small";
}

const ENERGY_ABBREV: Record<string, string> = {
  Grass: "G",
  Fire: "R",
  Water: "W",
  Lightning: "L",
  Psychic: "P",
  Fighting: "F",
  Darkness: "D",
  Metal: "M",
  Colorless: "C",
  Dragon: "N",
  Fairy: "Y",
};

export function EnergySymbol({ type, size = "normal" }: EnergySymbolProps) {
  const color = ENERGY_COLORS[type] || "#999";
  const abbrev = ENERGY_ABBREV[type] || type.charAt(0);

  return (
    <span
      className={cn(
        "pokemon-card__energy-symbol",
        size === "small" && "pokemon-card__energy-symbol--small",
      )}
      style={{ backgroundColor: color, color: type === "Lightning" || type === "Metal" || type === "Dragon" ? "#333" : "#fff" }}
      title={type}
    >
      {abbrev}
    </span>
  );
}

export function EnergyCostRow({ cost }: { cost: string[] }) {
  return (
    <div className="pokemon-card__attack-energy">
      {cost.map((t, i) => (
        <EnergySymbol key={i} type={t} size="small" />
      ))}
    </div>
  );
}
