import { elementMeta, type MeyCoreElement } from "@meymatrix/ui/elements";
import { MeyGlyph } from "@meymatrix/ui/glyph";

export type MeyTarotRarity = "common" | "uncommon" | "rare" | "mythic";

export interface MeyTarotCardProps {
  name: string;
  element: MeyCoreElement;
  tier: 1 | 2 | 3;
  rarity: MeyTarotRarity;
  description: string;
  /** Accent override — defaults to the element's accent color. */
  color?: string;
  className?: string;
}

const RARITY_COLOR: Record<MeyTarotRarity, string> = {
  common: "#9aa0a6",
  uncommon: "#4fd07a",
  rare: "#4aa3ff",
  mythic: "#d76bff",
};

/**
 * MeyTarotCard — a tarot (support mod) as a trading card. Framed plate, cost
 * pips, a bordered art well carrying the element's glyph (real art lands
 * post-early-access), a rules box and a rarity footer. No images by design.
 */
export default function MeyTarotCard({
  name,
  element,
  tier,
  rarity,
  description,
  color,
  className = "",
}: MeyTarotCardProps) {
  const meta = elementMeta(element);
  const accent = color ?? meta.accent;
  const rarityColor = RARITY_COLOR[rarity];

  return (
    <article
      className={`relative flex aspect-[5/7] w-full flex-col overflow-hidden rounded-2xl border-2 p-1.5 ${className}`}
      style={{
        borderColor: `${accent}88`,
        background: "linear-gradient(165deg, #1b1502 0%, #0a0802 100%)",
        boxShadow: `0 6px 22px rgba(0,0,0,0.45), inset 0 0 30px ${accent}12`,
      }}
      aria-label={`${name} — ${meta.label} tarot, ${rarity}, tier ${tier}`}
    >
      <div
        className="flex h-full flex-col rounded-xl border p-2.5"
        style={{ borderColor: `${accent}33` }}
      >
        {/* Header — name + cost */}
        <header className="flex items-start justify-between gap-2">
          <h3
            className="text-[13px] font-bold uppercase leading-tight tracking-wide text-white"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            {name}
          </h3>
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold"
            style={{ borderColor: `${accent}88`, color: accent, fontFamily: "var(--font-mono)" }}
            title={`Tier ${tier}`}
          >
            {tier}
          </span>
        </header>

        {/* Art well — the element glyph stands in for future art */}
        <div
          className="relative mt-2 flex flex-1 items-center justify-center overflow-hidden rounded-lg border"
          style={{
            borderColor: `${accent}40`,
            background: `radial-gradient(circle at 50% 45%, ${accent}22 0%, rgba(0,0,0,0.35) 70%)`,
          }}
        >
          <MeyGlyph element={element} size={64} style={{ color: accent }} />
          <span
            className="pointer-events-none absolute inset-0"
            style={{ boxShadow: `inset 0 0 24px ${accent}18` }}
            aria-hidden="true"
          />
        </div>

        {/* Type line */}
        <div
          className="mt-2 flex items-center justify-between text-[9px] uppercase tracking-[0.18em]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          <span className="text-text-muted">Tarot · Support</span>
          <span style={{ color: accent }}>{meta.label}</span>
        </div>

        {/* Rules box */}
        <div
          className="mt-1.5 rounded-md border bg-black/40 px-2.5 py-2"
          style={{ borderColor: `${accent}26` }}
        >
          <p className="text-[10px] leading-relaxed text-text-muted">{description}</p>
        </div>

        {/* Footer — rarity + set mark */}
        <footer className="mt-2 flex items-center justify-between">
          <span
            className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider"
            style={{ color: rarityColor, border: `1px solid ${rarityColor}55` }}
          >
            {rarity}
          </span>
          <span
            className="text-[9px] uppercase tracking-[0.2em] text-text-muted"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            MeyCult
          </span>
        </footer>
      </div>
    </article>
  );
}
