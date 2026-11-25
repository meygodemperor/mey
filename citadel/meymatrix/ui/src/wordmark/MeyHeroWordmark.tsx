"use client";

import type { CSSProperties, ReactNode } from "react";
import type { MeyElement } from "../elements";
import type { MeyMode } from "../brand/types";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { getElementTheme, resolveMeyComponent } from "../brand/registry";
import { MeyWordmark } from "./MeyWordmark";
import type { MeyWordmarkFont } from "./vars";
import "./hero-wordmark.css";

/** The hero lockup's default copy. `undefined` means "use the element default"
 * and `null` hides the piece. */
const HERO_COPY: Partial<Record<MeyElement, { tag?: string; caption?: string }>> = {
  fire: { caption: "The call sheet" },
  sun: { tag: "Wake up!", caption: "Awaken your superhero" },
};

export interface MeyHeroWordmarkProps {
  /** The element whose hero lockup to render. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Override the enterprise name — passed through to MeyWordmark. */
  name?: string;
  /** Force a mode — passed through to MeyWordmark. */
  mode?: MeyMode;
  /** Font for the wordmark's mark (part 2). */
  font?: MeyWordmarkFont;
  /** Mark color — passed through to MeyWordmark. */
  color?: string;
  /** Chisel depth — passed through to MeyWordmark. */
  chisel?: number;
  /** Tilted tag above the mark. `undefined` uses the element default; `null`
   * hides it. */
  tag?: ReactNode | null;
  /** Sticker line under the mark. `undefined` uses the element default; `null`
   * hides it. */
  caption?: ReactNode | null;
  className?: string;
  style?: CSSProperties;
}

export interface MeyHeroWordmarkImplProps extends MeyHeroWordmarkProps {
  element: MeyElement;
}

/**
 * MeyHeroWordmark — the hero lockup: a MeyWordmark with the element's hero
 * tag/caption. Fire gets "The call sheet" underneath; sun gets the
 * "Wake up!" tag above and "Awaken your superhero" below. Every other element
 * is just its plain wordmark unless copy is passed explicitly.
 *
 * The component composes MeyWordmark rather than rebuilding it, so the
 * element's canon lockup (and any brand override) stays intact. A brand may
 * replace the whole hero composition via `components.MeyHeroWordmark`.
 */
export function MeyHeroWordmark(props: MeyHeroWordmarkProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyHeroWordmark");
  const Impl = resolveMeyComponent<MeyHeroWordmarkImplProps>(
    element,
    "MeyHeroWordmark",
    MeyHeroWordmarkFallback,
  );
  return <Impl {...props} element={element} />;
}

function MeyHeroWordmarkFallback({
  element,
  name,
  mode,
  font,
  color,
  chisel,
  tag,
  caption,
  className,
  style,
}: MeyHeroWordmarkImplProps) {
  const defaults = HERO_COPY[element] ?? {};
  const resolvedTag = tag === undefined ? defaults.tag : tag;
  const resolvedCaption = caption === undefined ? defaults.caption : caption;
  // Single-mode elements carry their own canonical ink. Sun is light-only, so
  // its "Mey" prefix must stay black even when the ambient mode is dark.
  const themeModes = getElementTheme(element).modes;
  const resolvedMode = mode ?? (themeModes.length === 1 ? themeModes[0] : undefined);
  const classes = ["mey-hero-wordmark", `mey-hero-wordmark--${element}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={classes}
      data-mey-hero-wordmark
      data-hero-element={element}
      data-mode={resolvedMode}
      style={style}
    >
      <div className="mey-hero-wordmark__mark-wrap">
        {resolvedTag != null && (
          <span className="mey-hero-wordmark__tag">{resolvedTag}</span>
        )}
        <MeyWordmark
          element={element}
          name={name}
          mode={mode}
          font={font}
          color={color}
          chisel={chisel}
        />
      </div>

      {resolvedCaption != null && (
        <div className="mey-hero-wordmark__caption">
          <span className="mey-hero-wordmark__sticker">{resolvedCaption}</span>
        </div>
      )}
    </div>
  );
}
