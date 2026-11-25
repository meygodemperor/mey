"use client";

import { useMeyCustomize } from "@meymatrix/ui";

/**
 * KlipperBackground — the comic ambient stage. Each layer is driven by the
 * live customize effects, so presets can swap the mood.
 */
export default function KlipperBackground() {
  const { theme } = useMeyCustomize();
  const fx = theme.effects ?? [];
  if (fx.includes("still")) return null;

  return (
    <div aria-hidden="true">
      {/* Rays are the base stage — always present unless "still". */}
      <div className="kk-stage-layer kk-rays" />
      {fx.includes("glow") && <div className="kk-stage-layer kk-glow" />}
      {fx.includes("halftone") && <div className="kk-stage-layer kk-halftone" />}
      {fx.includes("grain") && <div className="kk-stage-layer kk-grain" />}
    </div>
  );
}
