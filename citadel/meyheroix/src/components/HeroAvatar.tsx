import { MeyEye } from "@meymatrix/ui";
import type { HeroRow } from "@/lib/types";

/** Burst-eye initials plate; swaps to the hero's uploaded photo when set. */
export default function HeroAvatar({ hero, size = 56 }: { hero: HeroRow; size?: number }) {
  if (hero.avatar_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={hero.avatar_url}
        alt={hero.display_name}
        width={size}
        height={size}
        className="shrink-0 rounded-full border-2 object-cover object-top"
        style={{ borderColor: "var(--mey-accent2)", width: size, height: size }}
      />
    );
  }
  const initials = hero.display_name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2"
      style={{
        width: size,
        height: size,
        borderColor: "var(--mey-accent2)",
        background: "var(--mey-surface-muted)",
        color: "var(--mey-text)",
      }}
      aria-hidden
    >
      <span className="absolute inset-0 grid place-items-center opacity-90">
        <MeyEye element="burst" size={size * 1.5} emblem crop />
      </span>
      <span
        className="relative font-bold"
        style={{ fontFamily: "var(--mey-font-heading)", fontSize: size * 0.34, textShadow: "0 1px 0 rgba(20,6,9,0.9)" }}
      >
        {initials}
      </span>
    </span>
  );
}
