"use client";

import { MeyEye } from "@/eye";
import { TagBox } from "@/components/comic";
import { toEyeMotion, useTheme } from "@/lib/store";
import { GLYPH_META, type GlyphId } from "@/lib/spell-registry";

/** SpellCrown — the full sequence riding a crown: paper tagbox, every
 * sigil left to right, navbar margin rules. Shared by CastButton and
 * the dialog header (single source). */
export function SpellCrown({
  sequence,
  className = "",
}: {
  sequence: GlyphId[];
  className?: string;
}) {
  const eyeMotion = toEyeMotion(useTheme((s) => s.motion));
  if (sequence.length === 0) return null;
  return (
    <TagBox color="paper" size="sm" className={`whitespace-nowrap px-5 py-2 ${className}`}>
      <span className="flex items-center gap-3" role="img" aria-label={`Sequence: ${sequence.map((g) => GLYPH_META[g].title).join(", ")}`}>
        {sequence.map((g, i) => (
          <span key={`${g}-${i}`} title={GLYPH_META[g].title}>
            <MeyEye variant={GLYPH_META[g].variant} size={20} glow={false} motion={eyeMotion} label={GLYPH_META[g].title} />
          </span>
        ))}
      </span>
    </TagBox>
  );
}
/** CastButton — the MeyGOD seal. Always a spell sequence riding the
 * crown (top tagbox, full sequence left to right) and a spell name at
 * the base (bottom tagbox). God-eye, stickered, never muted. */
export default function CastButton({
  sequence,
  name,
  eyeSize = 120,
  type = "button",
  onClick,
  label,
  className = "",
  crownClassName = "",
}: {
  /** full spell sequence for the crown tagbox */
  sequence: GlyphId[];
  /** spell name for the base tagbox */
  name: string;
  eyeSize?: number;
  type?: "button" | "submit";
  onClick?: () => void;
  label?: string;
  className?: string;
  /** extra classes for the crown (sequence) tagbox, e.g. nudge alignment */
  crownClassName?: string;
}) {
  const eyeMotion = toEyeMotion(useTheme((s) => s.motion));
  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={label ?? name}
      title={label ?? name}
      className={`relative inline-flex flex-col items-center gap-1 pb-6 transition-transform hover:-translate-y-0.5 ${className}`}
    >
      {sequence.length > 0 && (
        <SpellCrown sequence={sequence} className={`absolute left-1/2 top-0 z-10 -translate-x-1/2 ${crownClassName}`} />
      )}
      <MeyEye
        variant="god"
        size={eyeSize}
        float={false}
        glow={false}
        sticker={{ width: 4, edgeWidth: 10 }}
        motion={eyeMotion}
        label={label ?? name}
      />
      <TagBox color="red" size="lg" tint="#ff0606" className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap">
        {name}
      </TagBox>
    </button>
  );
}
