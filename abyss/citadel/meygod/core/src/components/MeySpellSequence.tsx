"use client";

import { cn } from "../cn";
import { MeyEye, type MeyEyeBrand } from "../eye";
import { resolveMeyComponent, type MeyEmblem } from "../brands";
import { toEyeMotion, type MeyMotion } from "../lib/motion";
import { MeyTagBox } from "./MeyTagBox";

export interface MeySpellGlyph {
  brand: MeyEyeBrand;
  title: string;
}

export type MeySpellTone = "surface" | "tag";

export interface MeySpellSequenceProps {
  glyphs: MeySpellGlyph[];
  /** Eye size inside the tag. Default 20. */
  size?: number;
  motion?: MeyMotion;
  /**
   * Visual treatment. "surface" (default) is a theme-aware dark pill that fits
   * any brand; "tag" is the comic-paper MeyTagBox (light-theme sites).
   */
  tone?: MeySpellTone;
  /** Active brand — resolves implementation overrides. */
  brand?: MeyEmblem;
  /** Die-cut sticker skin on the glyphs. Default off (tiny eyes stay clean). */
  sticker?: boolean;
  className?: string;
}

/**
 * MeySpellSequence — the page's spell rendered as a row of tiny MeyEyes.
 * Display-only; sigils never mute. The shrine nav positions it above the
 * center on mobile and below on desktop.
 */
export function MeySpellSequence(props: MeySpellSequenceProps) {
  const Impl = resolveMeyComponent(props.brand, "MeySpellSequence", MeySpellSequenceImpl);
  return <Impl {...props} />;
}

function MeySpellSequenceImpl({
  glyphs,
  size = 20,
  motion = "auto",
  tone = "surface",
  sticker = false,
  className,
}: MeySpellSequenceProps) {
  if (glyphs.length === 0) return null;
  const eyeMotion = toEyeMotion(motion);
  const eyes = (
    <span className="flex items-center gap-3">
      {glyphs.map((g, i) => (
        <span key={`${g.brand}-${i}`} title={g.title} className="block">
          <MeyEye brand={g.brand} size={size} glow={false} sticker={sticker} motion={eyeMotion} label={g.title} />
        </span>
      ))}
    </span>
  );

  return (
    <span
      role="img"
      aria-label={`Sequence: ${glyphs.map((g) => g.title).join(", ")}`}
      className={className}
    >
      {tone === "tag" ? (
        <MeyTagBox color="paper" size="sm" className="px-5 py-2">
          {eyes}
        </MeyTagBox>
      ) : (
        <span
          className={cn(
            "inline-flex items-center rounded-full border border-line bg-surface/80 px-4 py-1.5",
            "shadow-[0_0_20px_color-mix(in_srgb,var(--color-accent)_18%,transparent)] backdrop-blur-md"
          )}
        >
          {eyes}
        </span>
      )}
    </span>
  );
}
