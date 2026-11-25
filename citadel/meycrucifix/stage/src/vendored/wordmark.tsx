import type { ReactNode } from "react";
import "./wordmark.css";

/**
 * AvatarWordmark / AvatarHeroWordmark — the MeyAvatar lockup,
 * vendored from `@meymatrix/ui` unchanged in geometry: "Mey" in Chakra Petch,
 * "Avatar" in Asimovian with the accent glow, and the hero tag tilted over
 * the mark's right shoulder.
 */
export function AvatarWordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={["mey-wordmark", "mey-wordmark--avatar", className].filter(Boolean).join(" ")}
      role="img"
      aria-label="MeyAvatar"
    >
      <span className="mey-wordmark__mey">Mey</span>
      <span className="mey-wordmark__mark">Avatar</span>
    </span>
  );
}

export function AvatarHeroWordmark({
  tag,
  className = "",
}: {
  tag?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={["mey-hero-wordmark", "mey-hero-wordmark--avatar", className]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mey-hero-wordmark__mark-wrap">
        {tag != null && <span className="mey-hero-wordmark__tag">{tag}</span>}
        <AvatarWordmark />
      </div>
    </div>
  );
}
