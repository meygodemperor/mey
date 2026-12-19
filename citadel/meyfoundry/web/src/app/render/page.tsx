"use client";

import dynamic from "next/dynamic";
import { MeyPageChrome } from "@meymatrix/ui";
import { useEffect, useRef, useState } from "react";
import { angleFromParam, type AngleName } from "@/lib/angles";
import {
  DEFAULT_CHARACTER,
  baseIdForCharacter,
  type BaseId,
  type CharacterState,
} from "@/lib/character-types";
import {
  decalBakeCache,
  hydrateBakeCaches,
  ribbonBakeCache,
  setBakeCachePersistSink,
  type BakeCacheEntry,
  type SerializedGeometry,
} from "@/foundry/bake-cache";

const FoundryCanvas = dynamic(
  () => import("@/components/foundry/FoundryCanvas"),
  { ssr: false },
);

type Studio = { part: string | null; ghost: boolean; flat: boolean };
type RenderParams = {
  character: string;
  baseId: BaseId;
  angle: AngleName;
  stateCharacter: CharacterState | null;
  studio: Studio;
};
type WarmSnap = { character: string; angle?: string; studio?: Partial<Studio>; force?: boolean };

// Bake-cache disk sink, registered at MODULE scope: child effects
// (CharacterModel builds) run before this page's own effects, so an
// effect-registered sink would miss every first-load build (measured:
// ribbon entries never persisted). Module init runs before any render.
if (typeof window !== "undefined") {
  const pending: BakeCacheEntry[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let flushing: Promise<void> | null = null;
  // Serialized chunked flush: keepalive bodies cap at 64KB in Chrome
  // (a full hero's ribbons+decals blow past it and the fetch rejects
  // silently — measured: batman batch never landed). Chunk ≤48KB,
  // one POST in flight (server merge is read-modify-write).
  const flush = () => {
    timer = null;
    if (!pending.length) return;
    if (flushing) {
      void flushing.then(flush);
      return;
    }
    const batch = pending.splice(0, pending.length);
    flushing = (async () => {
      let chunk: BakeCacheEntry[] = [];
      let size = 0;
      const send = async (c: BakeCacheEntry[]) => {
        if (!c.length) return;
        await fetch("/api/bake-cache", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ entries: c }),
          keepalive: true,
        }).catch(() => undefined);
      };
      for (const e of batch) {
        const s = JSON.stringify(e).length + 1;
        if (size + s > 48_000 && chunk.length) {
          await send(chunk);
          chunk = [];
          size = 0;
        }
        chunk.push(e);
        size += s;
      }
      await send(chunk);
    })().finally(() => {
      flushing = null;
      if (pending.length) flush();
    });
  };
  setBakeCachePersistSink((cache, key, payload: SerializedGeometry) => {
    pending.push({ cache, key, payload });
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, 800);
  });
  window.addEventListener("pagehide", flush);
}

/**
 * Deterministic render route for the agentic loop + capture harness.
 * Fixed cameras/lights, no chrome, no controls. Sets
 * `window.__foundryReady` when the frame is on screen.
 * Params: ?character=<id>&angle=<front|side|back|three-quarter>
 *
 * Warm mode (SYSTEM-FIXES F2): `window.__foundryWarmSet(snap)` swaps
 * character (in-page fetch of the latest state via the character API)
 * and/or angle (React state) with ZERO navigation, so the persistent
 * foundry-renderd page can snapshot loop after loop. The ready signal
 * is cleared first and re-fired fresh by ReadySignal — a harness must
 * never read a stale ready.
 */
export default function RenderPage() {
  const [params, setParams] = useState<RenderParams | null>(null);
  const [readyNonce, setReadyNonce] = useState(0);
  const paramsRef = useRef<RenderParams | null>(null);
  paramsRef.current = params;
  const stateJsonRef = useRef<string>("");
  const nonceRef = useRef(0);

  // Warm bridge wiring (mount once). Bake sink lives at module scope.
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__foundryBakeStats = () => ({
      decal: decalBakeCache.stats(),
      ribbon: ribbonBakeCache.stats(),
    });
    w.__foundryWarmSet = async (snap: WarmSnap) => {
      const __t0 = performance.now();
      const __marks: Record<string, number> = {};
      w.__foundrySwapTimings = __marks;
      w.__foundryReadyTimings = { effectStartPending: 1 };
      const cur = paramsRef.current;
      w.__foundryReady = undefined;
      const angle = angleFromParam(snap.angle ?? cur?.angle ?? "front");
      const asBool = (v: unknown) => v === true || v === 1 || v === "1";
      const studio: Studio = snap.studio
        ? {
            part: typeof snap.studio.part === "string" ? snap.studio.part : null,
            ghost: asBool(snap.studio.ghost),
            flat: asBool(snap.studio.flat),
          }
        : (cur?.studio ?? { part: null, ghost: false, flat: false });
      const character = snap.character ?? cur?.character ?? "stock-hero";
      // ALWAYS fetch the latest state.json (the loop edits it between
      // snapshots); swap the character object only when it actually
      // changed, so an unchanged state stays a cheap angle switch.
      let stateCharacter: CharacterState | null = cur?.stateCharacter ?? null;
      let freshJson = "";
      try {
        const res = await fetch(
          `/api/character/${encodeURIComponent(character)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = (await res.json()) as { character: CharacterState };
          stateCharacter = data.character;
          freshJson = JSON.stringify(data.character);
        }
      } catch {
        /* keep current state object */
      }
      __marks.fetchMs = Math.round(performance.now() - __t0);
      const changed =
        !cur ||
        character !== cur.character ||
        (freshJson !== "" && freshJson !== stateJsonRef.current);
      w.__foundryLastSwap = changed ? "character" : "angle";
      __marks.toSetParamsMs = Math.round(performance.now() - __t0);
      const studioChanged = JSON.stringify(studio) !== JSON.stringify(cur?.studio);
      // Angle-only fast path: imperative rig switch in the canvas,
      // NO React commit (measured ~12s/commit under load — see
      // FoundryCanvas FixedRig bridge). The bridge re-fires ready.
      if (!changed && cur && !studioChanged && typeof w.__foundrySetAngle === "function") {
        void (w.__foundrySetAngle as (a: AngleName, c: string) => Promise<void>)(angle, character);
        __marks.afterSetParamsMs = Math.round(performance.now() - __t0);
        return { ok: true, swapped: "angle" };
      }
      // Character/studio path: nonce bump AFTER the fetch, batched
      // with setParams into one commit (bumping state before the
      // fetch starved fetch callbacks — measured 9-15s stalls).
      nonceRef.current++;
      setReadyNonce(nonceRef.current);
      if (!changed && cur) {
        setParams({ ...cur, angle, studio });
        __marks.afterSetParamsMs = Math.round(performance.now() - __t0);
        return { ok: true, swapped: "angle" };
      }
      stateJsonRef.current = freshJson;
      setParams({
        character,
        baseId: baseIdForCharacter(character),
        angle,
        stateCharacter,
        studio,
      });
      return { ok: true, swapped: "character" };
    };
    return () => {
      // (bake sink stays registered — module-scope, page-lifetime)
      delete w.__foundryWarmSet;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Hydrate the disk bake cache BEFORE first render so a daemon
      // restart does not rebuild garments (F2.4). Best-effort: any
      // failure just means cold builds this load.
      try {
        const res = await fetch("/api/bake-cache", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { entries?: BakeCacheEntry[] };
          if (Array.isArray(data.entries)) hydrateBakeCaches(data.entries);
        }
      } catch {
        /* memory-only cache still stands */
      }
      if (cancelled) return;
      const sp = new URLSearchParams(window.location.search);
      const character = sp.get("character") ?? "stock-hero";
      const angle = angleFromParam(sp.get("angle"));
      // Part studio (nextgen-2 T2): ?part=<recipeId>&ghost=1&flat=1
      const studio: Studio = {
        part: sp.get("part"),
        ghost: sp.get("ghost") === "1",
        flat: sp.get("flat") === "1",
      };
      // Agent-authored characters live in characters/<name>/state.json —
      // when one exists it wins over the stock base bodies.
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
      stateJsonRef.current = stateCharacter ? JSON.stringify(stateCharacter) : "";
      setParams({
        character,
        baseId: baseIdForCharacter(character),
        angle,
        stateCharacter,
        studio,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <MeyPageChrome hideNav fullBleed />
      <main className="h-dvh w-dvw overflow-hidden">
        {params ? (
          <FoundryCanvas
            character={
              params.stateCharacter ??
              { ...DEFAULT_CHARACTER, baseId: params.baseId }
            }
            mode="fixed"
            angle={params.angle}
            studio={params.studio}
            readyNonce={readyNonce}
            characterLabel={params.character}
            background="#201232"
          />
        ) : null}
      </main>
    </>
  );
}
