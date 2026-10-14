import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";

export interface MeyTabletProps {
  /** Enterprise brand — selects the token set / frieze identity. */
  brand?: MeyEmblem;
  /** Top frieze content. Defaults to a neutral geometric strip. */
  friezeTop?: ReactNode;
  /** Bottom frieze content. Defaults to a neutral geometric strip. */
  friezeBottom?: ReactNode;
  /** Hide the friezes (plain panel). */
  bare?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

const DEFAULT_FRIEZE = "◆ ◇ ◆ ◇ ◆ ◇ ◆ ◇ ◆ ◇ ◆ ◇ ◆ ◇ ◆ ◇ ◆ ◇ ◆ ◇ ◆ ◇ ◆ ◇";

/**
 * MeyTablet — the brand-aware framed panel proxy.
 *
 * The generic stone-tablet container every enterprise re-skins: a bordered
 * panel with decorative frieze strips top + bottom. Identity comes from the
 * brand's tokens; a brand may replace the whole implementation via
 * `components.MeyTablet` (re-build) — e.g. MeyVanguard's rally-poster frame,
 * MeyCult's hieroglyph tablet.
 */
export function MeyTablet(props: MeyTabletProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyTablet", MeyTabletImpl);
  return <Impl {...props} />;
}

function MeyTabletImpl({
  brand = "meygod",
  friezeTop,
  friezeBottom,
  bare = false,
  className,
  style,
  children,
}: MeyTabletProps) {
  const v = getBrand(brand);

  return (
    <section
      data-brand={brand}
      className={cn("mey-tablet", className)}
      style={{ ...v.cssVars, ...style }}
    >
      {!bare && (
        <div className="mey-tablet-frieze mey-tablet-frieze--top" aria-hidden="true">
          {friezeTop ?? DEFAULT_FRIEZE}
        </div>
      )}
      <div className="mey-tablet-body">{children}</div>
      {!bare && (
        <div className="mey-tablet-frieze mey-tablet-frieze--bottom" aria-hidden="true">
          {friezeBottom ?? DEFAULT_FRIEZE}
        </div>
      )}
    </section>
  );
}
