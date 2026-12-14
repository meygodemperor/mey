"use client";

import dynamic from "next/dynamic";
import { MeyButton } from "@meymatrix/ui";
import { useCharacterStore } from "@/lib/character-store";
import { BASES, type BaseId } from "@/lib/character-types";

const FoundryCanvas = dynamic(() => import("./FoundryCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center font-mono text-xs uppercase tracking-[0.2em] opacity-60">
      Heating the forge…
    </div>
  ),
});

/**
 * FoundryStage — the interactive viewport island (client-only). Base-body
 * picker v0; the phase-3 selector panel takes over this region.
 */
export default function FoundryStage() {
  const baseId = useCharacterStore((s) => s.character.baseId);
  const setBase = useCharacterStore((s) => s.setBase);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Base body">
        {(Object.entries(BASES) as [BaseId, (typeof BASES)[BaseId]][]).map(
          ([id, def]) => (
            <MeyButton
              key={id}
              variant={id === baseId ? "default" : "outline"}
              size="sm"
              onClick={() => setBase(id)}
              aria-pressed={id === baseId}
            >
              {def.label}
            </MeyButton>
          ),
        )}
        <span className="ml-1 font-mono text-[11px] uppercase tracking-[0.18em] opacity-60">
          drag to orbit · scroll to zoom
        </span>
      </div>
      <div className="earth-grid h-[440px] overflow-hidden rounded-2xl border border-white/10 sm:h-[560px]">
        <FoundryCanvas baseId={baseId} mode="orbit" />
      </div>
    </section>
  );
}
