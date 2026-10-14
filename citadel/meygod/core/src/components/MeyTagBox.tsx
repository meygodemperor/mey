import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";
import { MeyTagBoxBase } from "./comic";

export interface MeyTagBoxProps {
  /** Enterprise brand — selects the token set / tag skin. */
  brand?: MeyEmblem;
  color?: "red" | "ink" | "paper";
  alt?: boolean;
  size?: "sm" | "md" | "lg";
  tint?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * MeyTagBox — the brand-aware rotated highlight tag proxy.
 *
 * The comic/poster chip every enterprise re-skins: rotated fill, hard offset
 * shadow, Unbounded uppercase. Identity comes from the brand's tokens; a
 * brand may replace the implementation via `components.MeyTagBox`
 * (re-build). Custom tilts ride on `className`/`style` — transforms are not
 * additive, so a tilt rule replaces the base -2deg lean.
 */
export function MeyTagBox(props: MeyTagBoxProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyTagBox", MeyTagBoxImpl);
  return <Impl {...props} />;
}

function MeyTagBoxImpl({
  brand = "meygod",
  color,
  alt,
  size,
  tint,
  className,
  style,
  children,
}: MeyTagBoxProps) {
  const v = getBrand(brand);
  void v;
  return (
    <MeyTagBoxBase
      color={color}
      alt={alt}
      size={size}
      tint={tint}
      className={cn(className)}
    >
      <span style={style}>{children}</span>
    </MeyTagBoxBase>
  );
}
