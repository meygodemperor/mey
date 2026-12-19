"use client";

import { EMBLEMS, MeyEye, MeyPageChrome, type MeyCoreElement } from "@meymatrix/ui";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  DEFAULT_CHARACTER,
  baseIdForCharacter,
  type BaseId,
  type CharacterState,
} from "@/lib/character-types";

const PosterCanvas = dynamic(
  () => import("@/components/foundry/PosterCanvas"),
  { ssr: false },
);

/**
 * Poster route (Phase F) — cinematic single-frame hero presentation.
 * Presentation ONLY: never used for match scoring (that stays the raw
 * deterministic /render route). 4:5 composed frame (the harness sets
 * a 1000x1250 viewport), element-voiced CSS backdrop (?bg=<element>,
 * default earth), HTML lockup overlay (MeyEye kit emblem + hero name)
 * composited into the screenshot. Fixed camera/lights; sets
 * `window.__foundryReady` like /render.
 *   ?character=<id>&bg=<element>
 */
function bgElement(param: string | null): MeyCoreElement {
  const key = (param ?? "earth").toLowerCase();
  return (key in EMBLEMS ? key : "earth") as MeyCoreElement;
}

export default function PosterPage() {
  const [params, setParams] = useState<{
    character: string;
    baseId: BaseId;
    bg: MeyCoreElement;
    stateCharacter: CharacterState | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const sp = new URLSearchParams(window.location.search);
      const character = sp.get("character") ?? "stock-hero";
      const bg = bgElement(sp.get("bg"));
      let stateCharacter: CharacterState | null = null;
      try {
        const res = await fetch(
          `/api/character/${encodeURIComponent(character)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = (await res.json()) as { character: CharacterState };
          stateCharacter = data.character;
        }
      } catch {
        /* fall back to stock bases */
      }
      if (cancelled) return;
      setParams({ character, baseId: baseIdForCharacter(character), bg, stateCharacter });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!params) return null;
  const character =
    params.stateCharacter ?? { ...DEFAULT_CHARACTER, baseId: params.baseId };
  const accent = EMBLEMS[params.bg].accent;
  const heroName = (character.name || params.character)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toUpperCase();

  return (
    <>
      <MeyPageChrome hideNav fullBleed />
      <main
        className="relative h-dvh w-dvw overflow-hidden"
        style={{
          background: [
            `radial-gradient(ellipse 90% 55% at 50% 38%, ${accent}33 0%, transparent 62%)`,
            `radial-gradient(ellipse 120% 70% at 50% 108%, ${accent}26 0%, transparent 55%)`,
            "linear-gradient(180deg, #17102a 0%, #201232 52%, #120b21 100%)",
          ].join(", "),
        }}
      >
        <div className="absolute inset-0">
          <PosterCanvas character={character} characterLabel={params.character} />
        </div>
        {/* designed lockup overlay (composited into the poster frame) —
            top-left corner so raised blades/hands never collide */}
        <div className="pointer-events-none absolute top-0 left-0 pt-[3.5%] pl-[4%]">
          <MeyEye element={params.bg} emblem crop size={104} accent={accent} />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center pb-[5%]">
          <div
            className="mb-[2.2%] h-px w-[46%]"
            style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
          />
          <h1
            className="text-center font-bold tracking-[0.32em] text-[#f5f0ff]"
            style={{ fontSize: "clamp(28px, 4.6vw, 58px)", textShadow: "0 2px 18px rgba(0,0,0,0.55)" }}
          >
            {heroName}
          </h1>
          <p className="mt-[1.2%] text-center text-sm tracking-[0.5em] text-[#cfc4e8] uppercase">
            MeyFoundry · {params.bg}
          </p>
        </div>
      </main>
    </>
  );
}
