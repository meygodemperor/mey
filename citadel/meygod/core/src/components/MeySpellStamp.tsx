"use client";

import { cn } from "../cn";
import { resolveMeyComponent, type MeyEmblem } from "../brands";
import { MeySpellButton, type MeySpellButtonProps } from "./MeySpellButton";

export type MeySpellStampProps = MeySpellButtonProps;

/**
 * MeySpellStamp — the card seal. A `MeySpellButton` in its stamp treatment:
 * the glyph crown, the stickered sigil, and the spell's name, meant to be
 * placed so it straddles a card edge like a wax letter seal. Resolves its own
 * brand override, then defers to `MeySpellButton` (so re-skins of the button
 * flow through).
 */
export function MeySpellStamp(props: MeySpellStampProps) {
  const Impl = resolveMeyComponent(props.brand, "MeySpellStamp", MeySpellStampImpl);
  return <Impl {...props} />;
}

function MeySpellStampImpl({ size = "sm", className, ...rest }: MeySpellStampProps) {
  return (
    <MeySpellButton
      {...rest}
      size={size}
      className={cn("drop-shadow-[0_6px_10px_rgba(26,11,11,0.28)]", className)}
    />
  );
}
