"use client";

import { MeyButton, MeyCard, MeyInput } from "@meymatrix/ui";
import { useCallback, useEffect, useState } from "react";
import { useCharacterStore } from "@/lib/character-store";
import {
  BASES,
  SLOTS,
  type BaseId,
  type Slot,
} from "@/lib/character-types";
import {
  COLORWAYS,
  DEFAULT_COLORWAY,
  pieceById,
  piecesForSlot,
  type ColorwayPreset,
} from "@/lib/pieces";
import {
  deleteHero,
  listHeroes,
  newHeroId,
  saveHero,
  type HeroRecord,
} from "@/lib/hero-db";

const SLOT_LABELS: Record<Slot, string> = {
  suit: "Suit",
  cape: "Cape",
  mask: "Mask · hood",
  belt: "Belt",
  gloves: "Gloves · arms",
  boots: "Boots",
  emblem: "Emblem",
};

function ColorEditor({
  slot,
}: {
  slot: Slot;
}) {
  const piece = useCharacterStore((s) => s.character.slots[slot]);
  const setColors = useCharacterStore((s) => s.setColors);
  if (!piece) return null;
  const set = (patch: Partial<typeof piece.colors>) =>
    setColors(slot, { ...piece.colors, ...patch });
  const applyPreset = (preset: ColorwayPreset) => setColors(slot, preset.colors);
  const roles = [
    ["primary", "Primary"],
    ["secondary", "Secondary"],
    ["accent", "Accent"],
  ] as const;
  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5" aria-label="Colorways">
        {COLORWAYS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            title={preset.name}
            aria-label={`Colorway ${preset.name}`}
            onClick={() => applyPreset(preset)}
            className="h-7 w-7 rounded-full border border-white/25"
            style={{ background: preset.colors.primary }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {roles.map(([key, label]) => (
          <label
            key={key}
            className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] opacity-80"
          >
            <input
              type="color"
              value={piece.colors[key]}
              onChange={(e) => set({ [key]: e.target.value })}
              className="h-7 w-9 cursor-pointer rounded border border-white/20 bg-transparent"
              aria-label={`${label} colour`}
            />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}

/**
 * MeyForgePanel — the selector-mode costume panel (kit controls only).
 * Stacked slot sections (mobile-first; MeyTabStrip is link-based).
 */
export default function MeyForgePanel() {
  const character = useCharacterStore((s) => s.character);
  const setBase = useCharacterStore((s) => s.setBase);
  const setSlot = useCharacterStore((s) => s.setSlot);
  const clearSlot = useCharacterStore((s) => s.clearSlot);
  const randomize = useCharacterStore((s) => s.randomize);
  const reset = useCharacterStore((s) => s.reset);
  const load = useCharacterStore((s) => s.load);
  const [heroes, setHeroes] = useState<HeroRecord[]>([]);

  const refresh = useCallback(() => {
    listHeroes().then(setHeroes).catch(() => setHeroes([]));
  }, []);
  useEffect(refresh, [refresh]);

  const selectPiece = (slot: Slot, pieceId: string | null) => {
    if (!pieceId) {
      clearSlot(slot);
      return;
    }
    const current = character.slots[slot];
    // Procedural pieces wear their colours directly — give them forge-sane
    // defaults instead of the white GLB-tint "Original".
    const def = pieceById(pieceId);
    let colors = DEFAULT_COLORWAY;
    if (def?.kind === "cape") {
      colors = { primary: "#35205e", secondary: "#c9a227", accent: "#ffffff" };
    } else if (def?.kind === "belt") {
      colors = { primary: "#241040", secondary: "#c9a227", accent: "#ffffff" };
    } else if (def?.kind === "emblem") {
      colors = { primary: "#ffffff", secondary: "#ffd94d", accent: "#ffffff" };
    }
    setSlot(slot, {
      pieceId,
      colors: current?.pieceId === pieceId ? current.colors : colors,
    });
  };

  const handleSave = async () => {
    await saveHero({
      id: newHeroId(),
      name: character.name || "Untitled hero",
      character,
      updatedAt: Date.now(),
    });
    refresh();
  };

  const handleLoad = (record: HeroRecord) => load(record.character);
  const handleDelete = async (id: string) => {
    await deleteHero(id);
    refresh();
  };

  return (
    <MeyCard className="flex flex-col gap-5 p-4">
      <div className="flex flex-col gap-3">
        <MeyInput
          aria-label="Hero name"
          value={character.name}
          onChange={(e) => load({ ...character, name: e.target.value })}
          placeholder="Name your hero"
        />
        <div className="flex flex-wrap gap-2">
          <MeyButton size="sm" onClick={randomize}>Randomize</MeyButton>
          <MeyButton size="sm" variant="outline" onClick={reset}>Reset</MeyButton>
          <MeyButton
            size="sm"
            variant="secondary"
            onClick={() => window.dispatchEvent(new Event("foundry:export-png"))}
          >
            Export PNG
          </MeyButton>
          <MeyButton
            size="sm"
            variant="secondary"
            onClick={() => window.dispatchEvent(new Event("foundry:export-glb"))}
          >
            Export GLB
          </MeyButton>
        </div>
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
          Base body
        </h3>
        <div className="flex flex-wrap gap-2">
          {(Object.entries(BASES) as [BaseId, (typeof BASES)[BaseId]][]).map(
            ([id, def]) => (
              <MeyButton
                key={id}
                size="sm"
                variant={id === character.baseId ? "default" : "outline"}
                onClick={() => setBase(id)}
                aria-pressed={id === character.baseId}
              >
                {def.label}
              </MeyButton>
            ),
          )}
        </div>
      </section>

      {SLOTS.map((slot) => {
        const worn = character.slots[slot];
        const defs = piecesForSlot(slot, character.baseId);
        return (
          <section key={slot} className="flex flex-col gap-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
              {SLOT_LABELS[slot]}
              {worn ? (
                <span className="opacity-80">
                  {" · "}
                  {pieceById(worn.pieceId)?.label ?? worn.pieceId}
                </span>
              ) : null}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <MeyButton
                size="sm"
                variant={!worn ? "default" : "outline"}
                onClick={() => selectPiece(slot, null)}
                aria-pressed={!worn}
              >
                None
              </MeyButton>
              {defs.map((def) => (
                <MeyButton
                  key={def.id}
                  size="sm"
                  variant={worn?.pieceId === def.id ? "default" : "outline"}
                  onClick={() => selectPiece(slot, def.id)}
                  aria-pressed={worn?.pieceId === def.id}
                >
                  {def.label}
                </MeyButton>
              ))}
            </div>
            <ColorEditor slot={slot} />
          </section>
        );
      })}

      <section className="flex flex-col gap-2 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
            Saved heroes
          </h3>
          <MeyButton size="sm" onClick={handleSave}>Save hero</MeyButton>
        </div>
        {heroes.length === 0 ? (
          <p className="text-sm opacity-60">
            No saved heroes yet — this device only, works offline.
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {heroes.map((hero) => (
              <li
                key={hero.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-1.5"
              >
                <span className="min-w-0 truncate text-sm">{hero.name}</span>
                <span className="flex shrink-0 gap-1.5">
                  <MeyButton size="sm" variant="outline" onClick={() => handleLoad(hero)}>
                    Load
                  </MeyButton>
                  <MeyButton
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(hero.id)}
                    aria-label={`Delete ${hero.name}`}
                  >
                    Delete
                  </MeyButton>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </MeyCard>
  );
}
