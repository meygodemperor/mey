"use client";

import "./background.css";

/**
 * MeyCornerGlow — six ambient corner blobs. Static decoration; superseded by
 * an element's background canvas but still usable standalone.
 */
export default function MeyCornerGlow() {
  return (
    <>
      {(["tl", "tr", "bl", "br", "ct", "cb"] as const).map((c) => (
        <div key={c} className={`corner-glow corner-glow--${c}`} aria-hidden="true" />
      ))}
    </>
  );
}
