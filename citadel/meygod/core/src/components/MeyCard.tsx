import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";

export interface MeyCardProps {
  /** Enterprise brand — selects the token set / card skin. */
  brand?: MeyEmblem;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * MeyCard — the brand-aware card proxy.
 *
 * The generic surface panel every enterprise re-skins: no friezes, just the
 * frame. Identity comes from the brand's tokens and a `mey-card--{brand}`
 * modifier, so a brand may re-skin it in CSS or replace the whole
 * implementation via `components.MeyCard` (re-build) — e.g. MeyVanguard's
 * rally-poster card that mirrors its tablet.
 */
export function MeyCard(props: MeyCardProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyCard", MeyCardImpl);
  return <Impl {...props} />;
}

function MeyCardImpl({ brand = "meygod", className, style, children }: MeyCardProps) {
  const v = getBrand(brand);

  return (
    <div
      data-brand={brand}
      className={cn("mey-card", `mey-card--${brand}`, className)}
      style={{ ...v.cssVars, ...style }}
    >
      {children}
    </div>
  );
}
