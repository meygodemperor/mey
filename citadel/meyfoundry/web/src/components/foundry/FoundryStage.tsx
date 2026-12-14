"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useCharacterStore } from "@/lib/character-store";
import { loadCurrent, saveCurrent } from "@/lib/hero-db";
import MeyForgePanel from "./MeyForgePanel";

const FoundryCanvas = dynamic(() => import("./FoundryCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center font-mono text-xs uppercase tracking-[0.2em] opacity-60">
      Heating the forge…
    </div>
  ),
});

/**
 * FoundryStage — the forge workspace: 3D viewport beside the selector
 * panel (stacked on phones). Auto-saves the working hero offline and
 * restores it on load; the phase-4 agent edits load through the same
 * store via characters/<name>/state.json.
 */
export default function FoundryStage() {
  const character = useCharacterStore((s) => s.character);
  const load = useCharacterStore((s) => s.load);

  useEffect(() => {
    let cancelled = false;
    loadCurrent()
      .then((rec) => {
        if (!cancelled && rec) load(rec.character);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useCharacterStore.subscribe((s) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        saveCurrent(s.character).catch(() => {});
      }, 600);
    });
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, []);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="earth-grid h-[440px] overflow-hidden rounded-2xl border border-white/10 sm:h-[560px] lg:h-[640px]">
        <FoundryCanvas character={character} mode="orbit" />
      </div>
      <div className="lg:max-h-[640px] lg:overflow-y-auto lg:pr-1">
        <MeyForgePanel />
      </div>
    </div>
  );
}
