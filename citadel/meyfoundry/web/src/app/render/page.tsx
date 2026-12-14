"use client";

import dynamic from "next/dynamic";
import { MeyPageChrome } from "@meymatrix/ui";
import { useEffect, useState } from "react";
import { angleFromParam, type AngleName } from "@/lib/angles";
import {
  DEFAULT_CHARACTER,
  baseIdForCharacter,
  type BaseId,
} from "@/lib/character-types";

const FoundryCanvas = dynamic(
  () => import("@/components/foundry/FoundryCanvas"),
  { ssr: false },
);

/**
 * Deterministic render route for the agentic loop + capture harness.
 * Fixed cameras/lights, no chrome, no controls. Sets
 * `window.__foundryReady` when the frame is on screen.
 * Params: ?character=<id>&angle=<front|side|back|three-quarter>
 */
export default function RenderPage() {
  const [params, setParams] = useState<{
    character: string;
    baseId: BaseId;
    angle: AngleName;
  } | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const character = sp.get("character") ?? "stock-hero";
    setParams({
      character,
      baseId: baseIdForCharacter(character),
      angle: angleFromParam(sp.get("angle")),
    });
  }, []);

  return (
    <>
      <MeyPageChrome hideNav fullBleed />
      <main className="h-dvh w-dvw overflow-hidden">
        {params ? (
          <FoundryCanvas
            character={{ ...DEFAULT_CHARACTER, baseId: params.baseId }}
            mode="fixed"
            angle={params.angle}
            characterLabel={params.character}
            background="#201232"
          />
        ) : null}
      </main>
    </>
  );
}
