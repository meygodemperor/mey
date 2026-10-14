import { MeyEye } from "@meygod/core";
import type { MeyEyeBrand } from "@meygod/core";

export interface MeyCultBoosterPackProps {
  /** Cult display name, e.g. "MeyMasonry". */
  name: string;
  /** Eye geometry for the cult. */
  eye: MeyEyeBrand;
  /** Accent color. */
  color: string;
  /** How many the player receives (shown as "×N"). */
  count?: number;
  /** Cards per pack. Default 3. */
  cardsPerPack?: number;
  /** Tilt the pack for the "tossed on the table" look. Default true. */
  tilt?: boolean;
  className?: string;
}

/**
 * MeyCultBoosterPack — the simple booster-pack visual used as the sign-up
 * bonus. A wrapped paper pack: wordmark, cult sigil, and the card count.
 * Static art, no interactivity.
 */
export default function MeyCultBoosterPack({
  name,
  eye,
  color,
  count = 2,
  cardsPerPack = 3,
  tilt = true,
  className = "",
}: MeyCultBoosterPackProps) {
  return (
    <div
      className={`relative inline-block ${tilt ? "-rotate-3" : ""} ${className}`}
      style={{
        background: "linear-gradient(160deg, #1c1602 0%, #0e0b02 100%)",
        border: `2px solid ${color}`,
        borderRadius: 14,
        boxShadow: `4px 4px 0 #1a0b0b, 0 0 32px ${color}33`,
        padding: "18px 16px",
        width: 200,
      }}
      aria-label={`${name} booster pack — ${cardsPerPack} tarot cards, ${count} packs`}
    >
      {/* wax-seal strip */}
      <div
        aria-hidden="true"
        className="absolute left-0 right-0 top-1/2 h-1.5 -translate-y-1/2"
        style={{ background: `${color}66` }}
      />

      <div className="relative flex flex-col items-center gap-2 text-center">
        <span
          className="text-[10px] font-bold uppercase tracking-[0.3em]"
          style={{ fontFamily: "var(--font-logo)", color: "#ffe600" }}
        >
          MeyCult
        </span>
        <span className="block h-[64px] w-[64px]">
          <MeyEye brand={eye} accent={color} glow={color} size={64} />
        </span>
        <span
          className="text-sm font-bold uppercase tracking-[0.12em]"
          style={{ fontFamily: "var(--font-heading)", color }}
        >
          {name} booster
        </span>
        <span className="text-[11px] uppercase tracking-wider text-text-muted">
          {cardsPerPack} tarot · ×{count}
        </span>
      </div>
    </div>
  );
}
