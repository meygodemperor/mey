"use client";

import { MeyButton, MeyCard, MeyInput } from "@meymatrix/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useCharacterStore } from "@/lib/character-store";
import {
  BASES,
  GARMENT_LAYERS,
  type BaseId,
  type Colorway,
  type GarmentLayer,
  type GarmentState,
  type Slot,
} from "@/lib/character-types";
import {
  COLORWAYS,
  DEFAULT_COLORWAY,
  PIECES,
  pieceById,
  type ColorwayPreset,
  type PieceDef,
} from "@/lib/pieces";
import {
  deleteHero,
  listHeroes,
  newHeroId,
  saveHero,
  type HeroRecord,
} from "@/lib/hero-db";
import {
  presetHeroes,
  type BuiltHero,
} from "@/lib/built-heroes";
import { buildCatalog } from "@/foundry/catalog";
import { rankParts } from "@/foundry/match";
import { layerForRecipe } from "@/foundry/validate";
import { HERO_RAISE_GRIPS, HERO_RAISE_TARGETS } from "@/foundry/pose/targets";
import { POSE_NAMES } from "@/lib/poses";

const SLOT_LABELS: Record<Slot, string> = {
  suit: "Suit",
  cape: "Cape",
  mask: "Mask · hood",
  beard: "Beard",
  headMark: "Head mark · forehead sigil",
  belt: "Belt",
  gloves: "Gloves · arms · device",
  boots: "Boots",
  emblem: "Emblem",
  prop: "Prop · right hand",
  propLeft: "Prop · left hand",
};

const LAYER_LABELS: Record<GarmentLayer, string> = {
  underlayer: "Underlayer",
  suit: "Suit",
  armour: "Armour",
  belt: "Belt",
  cape: "Cape",
  props: "Props",
};

/** wear-slots shown inside each garment layer, in order */
const LAYER_SLOTS: Record<GarmentLayer, Slot[]> = {
  underlayer: ["suit"],
  suit: ["suit", "emblem"],
  armour: ["gloves", "boots"],
  belt: ["belt"],
  cape: ["cape"],
  props: ["prop", "propLeft"],
};

function defaultColorsFor(def: PieceDef): Colorway {
  // Procedural pieces wear their colours directly — give them forge-sane
  // defaults instead of the white GLB-tint "Original".
  switch (def.kind) {
    case "cape":
      return { primary: "#35205e", secondary: "#c9a227", accent: "#ffffff" };
    case "belt":
      return { primary: "#241040", secondary: "#c9a227", accent: "#ffffff" };
    case "emblem":
      return { primary: "#ffffff", secondary: "#ffd94d", accent: "#ffffff" };
    case "bodysuit":
      return { primary: "#f5f2ea", secondary: "#c9a227", accent: "#ffffff" };
    case "beard":
      return { primary: "#6b4a2f", secondary: "#c9a227", accent: "#ffffff" };
    case "device":
      return { primary: "#1c2430", secondary: "#ff3355", accent: "#ffffff" };
    case "prop":
      return { primary: "#ff2438", secondary: "#cfd4da", accent: "#ffffff" };
    default:
      return DEFAULT_COLORWAY;
  }
}

function ColorEditor({
  colors,
  onChange,
}: {
  colors: Colorway;
  onChange: (colors: Colorway) => void;
}) {
  const set = (patch: Partial<Colorway>) => onChange({ ...colors, ...patch });
  const applyPreset = (preset: ColorwayPreset) => onChange(preset.colors);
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
              value={colors[key]}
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
 * MeyForgePanel — selector-mode costume panel (kit controls only).
 * Phase E: garment layers (underlayer→props) + face section,
 * searchable picker (matcher-ranked per slot), pose chips
 * (presets + target-based hero-raise; no Euler editing).
 */
export default function MeyForgePanel() {
  const character = useCharacterStore((s) => s.character);
  const setBase = useCharacterStore((s) => s.setBase);
  const setGarment = useCharacterStore((s) => s.setGarment);
  const setFace = useCharacterStore((s) => s.setFace);
  const addMark = useCharacterStore((s) => s.addMark);
  const removeMark = useCharacterStore((s) => s.removeMark);
  const setEntryColors = useCharacterStore((s) => s.setEntryColors);
  const setPose = useCharacterStore((s) => s.setPose);
  const randomize = useCharacterStore((s) => s.randomize);
  const reset = useCharacterStore((s) => s.reset);
  const load = useCharacterStore((s) => s.load);
  const [heroes, setHeroes] = useState<HeroRecord[]>([]);
  // Built heroes (file-based round presets via /api/characters):
  // one click loads the round hero's full state into the viewport.
  const [builtHeroes, setBuiltHeroes] = useState<BuiltHero[]>([]);
  const [builtLoading, setBuiltLoading] = useState<string | null>(null);
  const [builtError, setBuiltError] = useState<string | null>(null);
  // Phase C.7 searchable picker: matcher-ranked parts per slot
  const [partQuery, setPartQuery] = useState("");
  const catalog = useMemo(() => buildCatalog(PIECES), []);

  const refresh = useCallback(() => {
    listHeroes().then(setHeroes).catch(() => setHeroes([]));
  }, []);
  useEffect(refresh, [refresh]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/characters")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: { heroes?: BuiltHero[] }) => {
        if (!cancelled) setBuiltHeroes(presetHeroes(data.heroes ?? []));
      })
      .catch(() => {
        if (!cancelled) setBuiltHeroes([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoadBuilt = async (hero: BuiltHero) => {
    setBuiltLoading(hero.slug);
    setBuiltError(null);
    try {
      const res = await fetch(`/api/character/${encodeURIComponent(hero.slug)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { character?: unknown };
      if (!data.character) throw new Error("no character in response");
      load(data.character);
    } catch (err) {
      setBuiltError(
        `Could not load ${hero.name} (${err instanceof Error ? err.message : String(err)}).`,
      );
    } finally {
      setBuiltLoading(null);
    }
  };

  const gender = character.baseId === "superhero-female" ? "female" : "male";
  const fitsGender = (def: PieceDef) => def.gender === "any" || def.gender === gender;

  const rankedDefs = (slot: Slot, defs: PieceDef[]): PieceDef[] => {
    if (!partQuery.trim()) return defs;
    const byId = new Map(defs.map((d) => [d.id, d]));
    return rankParts(catalog, { slot, text: partQuery })
      .map((r) => byId.get(r.entry.id))
      .filter((d): d is PieceDef => !!d);
  };

  const wornGarment = (slot: Slot, layer: GarmentLayer) =>
    character.garments.find((g) => {
      const def = pieceById(g.recipeId);
      return def?.slot === slot && layerForRecipe(def) === layer;
    });

  const makeEntry = (def: PieceDef, current?: GarmentState): GarmentState => ({
    recipeId: def.id,
    params: { ...def.params },
    palette:
      current?.recipeId === def.id && current.palette
        ? current.palette
        : defaultColorsFor(def),
  });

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

  const poseMode = character.pose?.targets
    ? "targets"
    : (character.pose?.preset ?? "t-pose");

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

      <section className="flex flex-col gap-2">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
          Pose
        </h3>
        <div className="flex flex-wrap gap-2">
          {POSE_NAMES.map((name) => (
            <MeyButton
              key={name}
              size="sm"
              variant={poseMode === name ? "default" : "outline"}
              onClick={() => setPose({ preset: name })}
              aria-pressed={poseMode === name}
            >
              {name === "t-pose"
                ? "T-pose"
                : name
                    .split("-")
                    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                    .join(" ")}
            </MeyButton>
          ))}
          <MeyButton
            size="sm"
            variant={poseMode === "targets" ? "default" : "outline"}
            onClick={() =>
              setPose({
                targets: structuredClone(HERO_RAISE_TARGETS),
                grips: structuredClone(HERO_RAISE_GRIPS),
              })
            }
            aria-pressed={poseMode === "targets"}
          >
            Hero raise · targets
          </MeyButton>
        </div>
      </section>

      <MeyInput
        aria-label="Search parts"
        value={partQuery}
        onChange={(e) => setPartQuery(e.target.value)}
        placeholder="Search parts (e.g. beard, pauldron, cape)…"
      />

      {GARMENT_LAYERS.map((layer) => (
        <section key={layer} className="flex flex-col gap-3">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
            {LAYER_LABELS[layer]}
          </h3>
          {LAYER_SLOTS[layer].map((slot) => {
            const worn = wornGarment(slot, layer);
            const wornIndex = worn ? character.garments.indexOf(worn) : -1;
            const allDefs = PIECES.filter(
              (d) => d.slot === slot && layerForRecipe(d) === layer && fitsGender(d),
            );
            const defs = rankedDefs(slot, allDefs);
            if (partQuery.trim() && defs.length === 0) return null;
            return (
              <div key={`${layer}-${slot}`} className="flex flex-col gap-1.5">
                <h4 className="font-mono text-[10px] uppercase tracking-[0.18em] opacity-60">
                  {SLOT_LABELS[slot]}
                  {worn ? (
                    <span className="opacity-80">
                      {" · "}
                      {pieceById(worn.recipeId)?.label ?? worn.recipeId}
                    </span>
                  ) : null}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  <MeyButton
                    size="sm"
                    variant={!worn ? "default" : "outline"}
                    onClick={() => worn && setGarment(null, worn.recipeId)}
                    aria-pressed={!worn}
                  >
                    None
                  </MeyButton>
                  {defs.map((def) => (
                    <MeyButton
                      key={def.id}
                      size="sm"
                      variant={worn?.recipeId === def.id ? "default" : "outline"}
                      onClick={() => setGarment(makeEntry(def, worn), def.id)}
                      aria-pressed={worn?.recipeId === def.id}
                    >
                      {def.label}
                    </MeyButton>
                  ))}
                </div>
                {worn && worn.palette ? (
                  <ColorEditor
                    colors={worn.palette}
                    onChange={(c) =>
                      setEntryColors({ kind: "garment", index: wornIndex }, c)
                    }
                  />
                ) : null}
              </div>
            );
          })}
        </section>
      ))}

      <section className="flex flex-col gap-3 border-t border-white/10 pt-4">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
          Face
        </h3>
        {(
          [
            {
              field: "hair" as const,
              label: "Hair · hood",
              defs: PIECES.filter(
                (d) =>
                  d.slot === "mask" &&
                  (d.kind === "glb" || d.kind === "hairmass") &&
                  !d.id.startsWith("eyebrows-") &&
                  fitsGender(d),
              ),
            },
            {
              field: "beard" as const,
              label: "Beard",
              defs: PIECES.filter((d) => d.slot === "beard" && fitsGender(d)),
            },
            {
              field: "brows" as const,
              label: "Brows",
              defs: PIECES.filter(
                (d) =>
                  (d.id.startsWith("eyebrows-") || d.kind === "brows") &&
                  fitsGender(d),
              ),
            },
          ]
        ).map((group) => {
          const worn = character.face[group.field];
          const defs = rankedDefs(
            group.field === "beard" ? "beard" : "mask",
            group.defs,
          );
          if (partQuery.trim() && defs.length === 0) return null;
          return (
            <div key={group.field} className="flex flex-col gap-1.5">
              <h4 className="font-mono text-[10px] uppercase tracking-[0.18em] opacity-60">
                {group.label}
                {worn ? (
                  <span className="opacity-80">
                    {" · "}
                    {pieceById(worn.recipeId)?.label ?? worn.recipeId}
                  </span>
                ) : null}
              </h4>
              <div className="flex flex-wrap gap-1.5">
                <MeyButton
                  size="sm"
                  variant={!worn ? "default" : "outline"}
                  onClick={() => setFace(group.field, null)}
                  aria-pressed={!worn}
                >
                  None
                </MeyButton>
                {defs.map((def) => (
                  <MeyButton
                    key={def.id}
                    size="sm"
                    variant={worn?.recipeId === def.id ? "default" : "outline"}
                    onClick={() => setFace(group.field, makeEntry(def, worn))}
                    aria-pressed={worn?.recipeId === def.id}
                  >
                    {def.label}
                  </MeyButton>
                ))}
              </div>
              {worn && worn.palette ? (
                <ColorEditor
                  colors={worn.palette}
                  onChange={(c) => setEntryColors({ kind: "face", field: group.field }, c)}
                />
              ) : null}
            </div>
          );
        })}
        <div className="flex flex-col gap-1.5">
          <h4 className="font-mono text-[10px] uppercase tracking-[0.18em] opacity-60">
            Marks{character.face.marks.length ? ` · ${character.face.marks.length} worn` : ""}
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {PIECES.filter(
              (d) => (d.slot === "headMark" || d.kind === "forecurl") && fitsGender(d),
            ).map((def) => {
              const idx = character.face.marks.findIndex((m) => m.recipeId === def.id);
              const active = idx >= 0;
              return (
                <MeyButton
                  key={def.id}
                  size="sm"
                  variant={active ? "default" : "outline"}
                  onClick={() =>
                    active
                      ? removeMark(idx)
                      : addMark(makeEntry(def))
                  }
                  aria-pressed={active}
                >
                  {def.label}
                </MeyButton>
              );
            })}
          </div>
          {character.face.marks[0]?.palette ? (
            <ColorEditor
              colors={character.face.marks[0].palette}
              onChange={(c) => setEntryColors({ kind: "mark", index: 0 }, c)}
            />
          ) : null}
        </div>
      </section>

      <section className="flex flex-col gap-2 border-t border-white/10 pt-4">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
          Built heroes
        </h3>
        <p className="text-sm opacity-60">
          Round-built presets from files — load one to view it instantly.
          Edits stay local until you Save below.
        </p>
        {builtHeroes.length === 0 ? (
          <p className="text-sm opacity-60">No built heroes found.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {builtHeroes.map((hero) => (
              <li
                key={hero.slug}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-1.5"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm">{hero.name}</span>
                  <span className="block truncate font-mono text-[10px] uppercase tracking-[0.14em] opacity-60">
                    {BASES[hero.baseId as BaseId]?.label ?? hero.baseId}
                  </span>
                </span>
                <MeyButton
                  size="sm"
                  variant="outline"
                  onClick={() => void handleLoadBuilt(hero)}
                  disabled={builtLoading === hero.slug}
                  aria-label={`Load built hero ${hero.name}`}
                >
                  {builtLoading === hero.slug ? "Loading…" : "Load"}
                </MeyButton>
              </li>
            ))}
          </ul>
        )}
        {builtError ? (
          <p className="text-sm opacity-80" role="alert">
            {builtError}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-2 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
            Saved heroes
          </h3>
          <MeyButton size="sm" onClick={handleSave}>Save hero</MeyButton>
        </div>
        <p className="text-sm opacity-60">
          Your local edits on this device (IndexedDB) — separate from the
          built presets above.
        </p>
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
                    variant="outline"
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
