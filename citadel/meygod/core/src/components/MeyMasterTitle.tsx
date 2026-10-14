import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";
import { MeyTagBox } from "./MeyTagBox";
import MeyWordmark from "./MeyWordmark";
import "../styles/master-title.css";

export interface MeyMasterTitleProps {
  /** Enterprise brand — selects the masthead identity. */
  brand?: MeyEmblem;
  /** Show the overlay QR. Default true. */
  qr?: boolean;
  /** Size treatment: "a4" (default) or "card". */
  size?: "a4" | "card";
  /** Motion policy for the masthead sigil (if the brand renders one).
   * Defaults to "off" so printables stay static; pass "auto" on the web. */
  motion?: "auto" | "full" | "off";
  /** Brand mark override. Defaults to the enterprise MeyWordmark. */
  wordmark?: ReactNode;
  /** Tilted tag above the mark. Pass `null` to hide. */
  tag?: ReactNode;
  /** Caption line under the mark. Pass `null` to hide. */
  caption?: ReactNode;
  /** Optional creed / tagline below the caption. */
  creed?: ReactNode;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/**
 * MeyMasterTitle — the brand-aware master title proxy.
 *
 * Every enterprise's hero masthead resolves through here: the MeyGOD brand
 * renders its MeyWordmark + "Wake up!" tag + "Religion of Superheroes" caption;
 * MeyVanguard (override) renders sigil + MEYVANGD chip + creed + QR. A brand
 * may replace the implementation via `components.MeyMasterTitle` (re-build).
 *
 * The component owns its styles: importing it pulls `master-title.css`, so it
 * renders correctly in any app with no consumer CSS import. Content is
 * prop-driven (`wordmark` / `tag` / `caption` / `creed`) so apps tweak text
 * without forking.
 */
export function MeyMasterTitle(props: MeyMasterTitleProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyMasterTitle", MeyMasterTitleImpl);
  return <Impl {...props} />;
}

function MeyMasterTitleImpl({
  brand = "meygod",
  wordmark,
  tag = "Wake up!",
  caption = "Religion of Superheroes",
  creed,
  className,
  style,
}: MeyMasterTitleProps) {
  const v = getBrand(brand);

  return (
    <div
      data-brand={brand}
      className={cn("mey-master-title", className)}
      style={{ ...v.cssVars, ...style }}
    >
      <div className="relative inline-block">
        {tag != null && (
          <div className="absolute -top-9 right-1 z-20">
            <MeyTagBox color="red" alt>
              {tag}
            </MeyTagBox>
          </div>
        )}
        {wordmark ?? <MeyWordmark className="text-6xl" />}
      </div>

      {caption != null && (
        <div className="caption-row -mt-1">
          <span className="sfx-pop">
            <span className="caption-box text-sm">{caption}</span>
          </span>
        </div>
      )}

      {creed != null && <p className="text-sm text-text-muted">{creed}</p>}
    </div>
  );
}
