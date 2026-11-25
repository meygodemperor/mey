import type { HoloStyle } from "@/lib/templateParser";
import { ENERGY_COLORS } from "@/lib/energySymbols";
import { EnergyCostRow } from "./EnergySymbol";
import { getHoloComponent } from "./HoloFoil";
import { preloadFonts } from "@/lib/fonts";
import { useEffect, useMemo, useCallback } from "react";

export interface PokemonCardValues {
  pokemon_name?: string | number;
  hp?: string | number;
  card_type?: string | number;
  stage?: string | number;
  evolves_from?: string | number;
  category?: string | number;
  height?: string | number;
  weight?: string | number;
  card_art?: string | number;
  ability_name?: string | number;
  ability_text?: string | number;
  attack_name?: string | number;
  attack_damage?: string | number;
  attack_text?: string | number;
  attack_cost?: string | number;
  weakness_type?: string | number;
  weakness_value?: string | number;
  resist_type?: string | number;
  retreat_cost?: string | number;
  flavor_text?: string | number;
  artist?: string | number;
  set_code?: string | number;
  set_number?: string | number;
  rarity?: string | number;
  regulation_mark?: string | number;
  holo_style?: string | number;
  [key: string]: string | number | undefined;
}

interface PokemonCardProps {
  values: PokemonCardValues;
  holoStyle?: HoloStyle;
  scale?: number;
  className?: string;
  interactive?: boolean;
  onImageUrlChange?: (url: string) => void;
}

function s(v: string | number | undefined): string {
  if (v === undefined || v === null) return "";
  return String(v);
}

const TYPE_CLASS_MAP: Record<string, string> = {
  Grass: "pokemon-card--grass", Fire: "pokemon-card--fire",
  Water: "pokemon-card--water", Lightning: "pokemon-card--lightning",
  Psychic: "pokemon-card--psychic", Fighting: "pokemon-card--fighting",
  Darkness: "pokemon-card--darkness", Metal: "pokemon-card--metal",
  Colorless: "pokemon-card--colorless", Dragon: "pokemon-card--dragon",
  Fairy: "pokemon-card--fairy",
};

const ENERGY_ABBREV: Record<string, string> = {
  Grass: "G", Fire: "R", Water: "W", Lightning: "L",
  Psychic: "P", Fighting: "F", Darkness: "D", Metal: "M",
  Colorless: "C", Dragon: "N", Fairy: "Y",
};

const DEFAULT_ART = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/699.png";

function parseCost(costStr: string | number | undefined): string[] {
  const raw = s(costStr).trim();
  if (!raw) return [];
  return raw.split(",").map((t) => t.trim()).filter(Boolean);
}

export function PokemonCard({
  values,
  holoStyle,
  scale = 1,
  className = "",
  interactive = true,
  onImageUrlChange,
}: PokemonCardProps) {
  useEffect(() => {
    preloadFonts();
  }, []);

  const typeStr = s(values.card_type) || "Water";
  const typeClass = TYPE_CLASS_MAP[typeStr] || "pokemon-card--water";
  const typeColor = ENERGY_COLORS[typeStr] || "#05A8D9";
  const typeAbbrev = ENERGY_ABBREV[typeStr] || "W";
  const cost = useMemo(() => parseCost(values.attack_cost), [values.attack_cost]);
  const hasAbility = Boolean(s(values.ability_name));
  const hasAttack = Boolean(s(values.attack_name));
  const hasResistance = s(values.resist_type) && s(values.resist_type) !== "None";
  const HoloComponent = holoStyle && holoStyle !== "None" ? getHoloComponent(holoStyle) : null;

  const artUrl = s(values.card_art) || DEFAULT_ART;

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const text = e.clipboardData.getData("text/plain");
      if (text && onImageUrlChange && /^https?:\/\/.*\.(png|jpg|jpeg|gif|webp)/i.test(text.trim())) {
        onImageUrlChange(text.trim());
      }
    },
    [onImageUrlChange],
  );

  return (
    <div
      className={`pokemon-card ${typeClass} ${className} ${interactive ? "cursor-pointer" : ""}`}
      style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}
      onPaste={onImageUrlChange ? handlePaste : undefined}
      tabIndex={onImageUrlChange ? 0 : undefined}
    >
      <div className="pokemon-card__bg-texture" />
      <div className="pokemon-card__border" />
      <div className="pokemon-card__inner-border" />

      {s(values.stage) && (
        <div className="pokemon-card__stage-badge">{s(values.stage)}</div>
      )}
      {s(values.evolves_from) && (
        <div className="pokemon-card__evolves-from">
          Evolves from {s(values.evolves_from)}
        </div>
      )}

      <div className="pokemon-card__name-bar">
        <span className="pokemon-card__name">{s(values.pokemon_name) || "Pokémon"}</span>
        <span className="pokemon-card__hp">
          <span className="pokemon-card__hp-label">HP</span>
          {s(values.hp) || "0"}
        </span>
      </div>

      <div
        className="pokemon-card__type-logo"
        style={{
          backgroundColor: typeColor,
          color: ["Lightning", "Colorless", "Metal", "Dragon"].includes(typeStr) ? "#333" : "#fff",
        }}
      >
        {typeAbbrev}
      </div>

      <div className="pokemon-card__art-window">
        <img
          src={artUrl}
          alt={s(values.pokemon_name)}
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      </div>

      <div style={{ position: "absolute", top: 640, left: 58, right: 58 }}>
        {hasAbility && (
          <>
            <div className="pokemon-card__ability-name">{s(values.ability_name)}</div>
            <div className="pokemon-card__ability-text" style={{ marginTop: 3, marginBottom: 8 }}>
              {s(values.ability_text)}
            </div>
          </>
        )}

        {hasAttack && (
          <>
            <hr className="pokemon-card__divider" style={{ margin: "8px 0" }} />
            <div className="pokemon-card__attack-row" style={{ marginBottom: 4 }}>
              <EnergyCostRow cost={cost} />
              <div className="pokemon-card__attack-name">{s(values.attack_name)}</div>
              <div className="pokemon-card__attack-damage">{s(values.attack_damage)}</div>
            </div>
            <div className="pokemon-card__attack-text">{s(values.attack_text)}</div>
          </>
        )}
      </div>

      <div style={{ position: "absolute", top: 810, left: 58, right: 58 }}>
        <hr className="pokemon-card__divider" style={{ margin: "6px 0" }} />
        <div className="pokemon-card__wr-row">
          <div className="pokemon-card__wr-item">
            Weakness: {s(values.weakness_type)} {s(values.weakness_value)}
          </div>
          {hasResistance && (
            <div className="pokemon-card__wr-item">
              Resistance: {s(values.resist_type)}
            </div>
          )}
          <div className="pokemon-card__wr-item" style={{ marginLeft: "auto" }}>
            Retreat:{" "}
            {Array.from({ length: Number(s(values.retreat_cost)) || 0 }, (_, i) => (
              <span key={i} className="pokemon-card__energy-symbol pokemon-card__energy-symbol--small energy--Colorless" style={{ display: "inline-flex", marginLeft: 2 }}>
                C
              </span>
            ))}
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", bottom: 26, left: 58, right: 58 }}>
        <hr className="pokemon-card__divider" style={{ marginBottom: 6 }} />
        <div className="pokemon-card__pokedex-info" style={{ marginBottom: 3 }}>
          No. 699 &nbsp; {s(values.category)} &nbsp; HT: {s(values.height)} &nbsp; WT: {s(values.weight)}
        </div>
        <div className="pokemon-card__flavor-text" style={{ marginBottom: 5 }}>
          {s(values.flavor_text)}
        </div>
        <div className="pokemon-card__info-bar">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div className="pokemon-card__set-code-box">{s(values.set_code)}</div>
            <span className="pokemon-card__reg-mark">{s(values.regulation_mark)}</span>
            <span className="pokemon-card__set-number">{s(values.set_number)}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span className="pokemon-card__artist">Illus. {s(values.artist)}</span>
            <span className="pokemon-card__rarity-star">★</span>
          </div>
        </div>
        <div className="pokemon-card__copyright" style={{ marginTop: 4 }}>
          ©2026 Pokémon. ©1995–2026 Nintendo / Creatures Inc. / GAME FREAK inc.
        </div>
      </div>

      {HoloComponent && <HoloComponent />}
    </div>
  );
}
