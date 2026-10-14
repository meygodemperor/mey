"use client";

import type { ComponentType } from "react";
import { cn } from "../cn";
import { MeyEye, type MeyEyeBrand } from "../eye";
import { resolveMeyComponent, type MeyEmblem } from "../brands";
import { toEyeMotion, type MeyMotion } from "../lib/motion";
import { MeyTagBox } from "./MeyTagBox";
import type { MeySpellGlyph } from "./MeySpellSequence";
import type { MeyNavLinkProps } from "./MeyNav";

export type MeySpellButtonSize = "sm" | "md" | "lg";

export interface MeySpellButtonProps {
  /** Full glyph sequence riding the crown, left → right. */
  glyphs: MeySpellGlyph[];
  /** The spell's name — worn on the base tag. */
  name: string;
  /** sm / md / lg. Default md (the inspiration size). */
  size?: MeySpellButtonSize;
  /** MeySigil at the heart of the seal. Default the god eye. */
  eye?: MeyEyeBrand;
  /** Base tag fill override; defaults to the active brand accent. */
  tint?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  /** Render as a link instead of a button (a spell that navigates). */
  href?: string;
  /** Framework link (e.g. next/link) used when `href` is set. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  /** Active brand — resolves implementation overrides. */
  brand?: MeyEmblem;
  motion?: MeyMotion;
  disabled?: boolean;
  className?: string;
  /** Accessible label; defaults to the spell name. */
  label?: string;
}

const AnchorLink = ({ href, className, style, children }: MeyNavLinkProps) => (
  <a href={href} className={className} style={style}>
    {children}
  </a>
);

const SIZES: Record<
  MeySpellButtonSize,
  { eye: number; glyph: number; name: "sm" | "md" | "lg"; pb: string }
> = {
  sm: { eye: 84, glyph: 16, name: "sm", pb: "pb-5" },
  md: { eye: 120, glyph: 20, name: "lg", pb: "pb-6" },
  lg: { eye: 164, glyph: 24, name: "lg", pb: "pb-7" },
};

/**
 * MeySpellButton — the generic spelled button: a glyph sequence riding a
 * paper crown, a stickered sigil at the heart, and the spell's name on a
 * colored tag at the base. Display and action only; sigils never mute.
 */
export function MeySpellButton(props: MeySpellButtonProps) {
  const Impl = resolveMeyComponent(props.brand, "MeySpellButton", MeySpellButtonImpl);
  return <Impl {...props} />;
}

function MeySpellButtonImpl({
  glyphs,
  name,
  size = "md",
  eye = "god",
  tint,
  onClick,
  type = "button",
  href,
  LinkComponent = AnchorLink,
  motion = "auto",
  disabled = false,
  className,
  label,
}: MeySpellButtonProps) {
  const eyeMotion = toEyeMotion(motion);
  const cfg = SIZES[size];
  const aria = label ?? name;

  const shell = cn(
    "relative inline-flex flex-col items-center",
    cfg.pb,
    disabled ? "cursor-not-allowed" : "transition-transform hover:-translate-y-0.5",
    className
  );

  const inner = (
    <>
      {glyphs.length > 0 && (
        <span className="absolute left-1/2 top-0 z-10 -translate-x-1/2">
          <MeyTagBox color="paper" size="sm" className="whitespace-nowrap px-5 py-2">
            <span
              className="flex items-center gap-3"
              role="img"
              aria-label={`Sequence: ${glyphs.map((g) => g.title).join(", ")}`}
            >
              {glyphs.map((g, i) => (
                <span key={`${g.brand}-${i}`} title={g.title} className="block">
                  <MeyEye
                    brand={g.brand}
                    size={cfg.glyph}
                    glow={false}
                    motion={eyeMotion}
                    label={g.title}
                  />
                </span>
              ))}
            </span>
          </MeyTagBox>
        </span>
      )}

      <MeyEye
        brand={eye}
        size={cfg.eye}
        float={false}
        glow={false}
        sticker
        motion={eyeMotion}
        label={aria}
      />

      <MeyTagBox
        color="red"
        size={cfg.name}
        tint={tint ?? "var(--color-accent, #ff0606)"}
        className={cn(
          "absolute bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap",
          disabled && "opacity-60"
        )}
      >
        {name}
      </MeyTagBox>
    </>
  );

  // A spell that navigates renders as a link; otherwise a real button.
  if (href && !disabled) {
    const Link = LinkComponent;
    return (
      <Link href={href} className={shell} style={{ color: "var(--color-text)" }}>
        {inner}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={aria}
      title={aria}
      className={shell}
    >
      {inner}
    </button>
  );
}
