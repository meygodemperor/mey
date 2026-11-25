"use client";

import "../../styles/background.css";

/**
 * MeyCornerGlow — six fixed ambient blobs (four corners + center
 * top/bottom). Renders once at the app root. Ported from the abyss obelisk.
 */
export default function MeyCornerGlow() {
  return (
    <>
      <div className="corner-glow corner-glow--tl" />
      <div className="corner-glow corner-glow--tr" />
      <div className="corner-glow corner-glow--bl" />
      <div className="corner-glow corner-glow--br" />
      <div className="corner-glow corner-glow--ct" />
      <div className="corner-glow corner-glow--cb" />
    </>
  );
}
