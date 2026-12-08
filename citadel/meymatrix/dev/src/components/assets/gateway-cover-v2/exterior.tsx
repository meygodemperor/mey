"use client";

import type { CSSProperties } from "react";
import {
  MeyEyeTag,
  MeyGateway,
  useMeyMode,
  type MeyGatewayElement,
} from "@meymatrix/ui";
import { MeyChiselLayers } from "@meymatrix/ui/wordmark";

/**
 * MeyGateway book-cover v2 — exterior sheet only (front + back outer).
 *
 * v2 is a clean rebuild of v1's exterior panels under `gwv-*` classes so the
 * two assets never share rules. Content is identical to the current v1
 * exterior: front = $1B over the tagless mandala over the way lockup;
 * back = MeyAvatar over the tagged mandala at 133mm.
 *
 * Identity stays explicit where the data names the eye — the sun-voiced
 * bottom tags (the /transcend board skin) and the direct way lockup (the
 * registry returns the generic fallback, so v2 renders the canon mark
 * itself, byte-identical to the live MeyGateway mark).
 */

/** Bottom tag per gateway seat — the daily transcendence, done every day.
 * Local copy mirroring meyavatar and meycrucifix. */
const COVER_TAGS: Record<MeyGatewayElement, string> = {
  wheel: "Boulder",
  cross: "Sacrifice",
  sky: "Transcend",
  fire: "Exercise",
  air: "Meditation",
  earth: "Labor",
  water: "Read",
  sun: "Trial",
  lightning: "Inspiration",
  abyss: "Failure",
  shadow: "Celebrate",
  tree: "Help",
};

function coverTags(element: MeyGatewayElement) {
  const title = COVER_TAGS[element];
  if (!title) return undefined;
  return {
    // Ink (outline) skin: the pack is B&W-native, and outline plates stay
    // colourable like the stronghold board. Sun-voiced, like /transcend.
    bottomTag: (
      <MeyEyeTag element="sun" variant="ink" size="sm">
        {title}
      </MeyEyeTag>
    ),
  };
}

/** Corner crop ticks for one panel's cut box — foreground ink (borders),
 * never backgrounds, so they survive physical print. */
function CutTicks() {
  return (
    <div className="gwv-ticks" aria-hidden="true">
      <i className="gwv-ticks__tl" />
      <i className="gwv-ticks__tr" />
      <i className="gwv-ticks__bl" />
      <i className="gwv-ticks__br" />
    </div>
  );
}

/** The way lockup, rendered directly — byte-identical to the live
 * MeyGateway mark (prefix + chisel extrusion + face). */
function GwvWayLockup() {
  const { mode } = useMeyMode();
  return (
    <span
      className="mey-wordmark mey-wordmark--way"
      data-mey-wordmark="true"
      data-wordmark-element="way"
      data-mode={mode}
      style={{ "--mey-wordmark-accent": "#9146ef" } as CSSProperties}
      role="img"
      aria-label="MeyGateway"
    >
      <span className="mey-wordmark__mey">Mey</span>
      <span className="mey-wordmark__mark">
        <MeyChiselLayers text="Gateway" depth={0.18} color="var(--mey-wordmark-accent, #9146ef)" />
        <span className="mey-wordmark__face">Gateway</span>
      </span>
    </span>
  );
}

/** Front outer: the billion, the tagless mandala, the way lockup. */
export function GwvFrontPanel() {
  return (
    <section className="gwv-panel gwv-front" aria-label="MeyGateway book cover — front outer">
      <div className="gwv-cut">
        <div className="gwv-billion" role="img" aria-label="One billion dollars">
          <svg viewBox="0 12 1200 150" aria-hidden="true" focusable="false">
            <text
              x="600"
              y="145"
              textAnchor="middle"
              fontFamily="Oswald, system-ui, sans-serif"
              fontSize="165"
              fontWeight="700"
              letterSpacing="2"
              fill="#ffffff"
              stroke="#111111"
              strokeWidth="3"
              paintOrder="stroke fill"
            >
              <tspan className="gwv-billion__solid" fill="#111111" stroke="none">$</tspan>1
              <tspan className="gwv-billion__comma" fill="#111111" stroke="none">,</tspan>000
              <tspan className="gwv-billion__comma" fill="#111111" stroke="none">,</tspan>000
              <tspan className="gwv-billion__comma" fill="#111111" stroke="none">,</tspan>000
            </text>
          </svg>
        </div>

        <div className="gwv-mandala">
          <MeyGateway emblem fluid label="MeyGateway mandala — twelve seated eyes" />
        </div>

        <div className="gwv-lockup">
          <GwvWayLockup />
        </div>
      </div>
      <CutTicks />
    </section>
  );
}

/** The founder's superhero name, ported from `@gateway` (unresolvable alias
 * in dev, like the tag map). `GOD` keeps the sun canon: red, uppercase
 * Ruthless Wreckin. `Emperor` is Chakra Petch in the ambient ink. */
function GwvGodEmperor({ className }: { className?: string }) {
  const classes = ["god-emperor", className].filter(Boolean).join(" ");
  return (
    <span className={classes} aria-label="GodEmperor">
      <span className="god-emperor__god" aria-hidden="true">
        GOD
      </span>
      <span className="god-emperor__emperor" aria-hidden="true">
        Emperor
      </span>
    </span>
  );
}

/** Back outer: GodEmperor over the tagged mandala. */
export function GwvBackPanel() {
  return (
    <section className="gwv-panel gwv-back" aria-label="MeyGateway book cover — back outer">
      <div className="gwv-cut">
        <div className="gwv-avatar">
          <GwvGodEmperor />
        </div>

        <div className="gwv-mandala gwv-mandala--tagged">
          <MeyGateway
            emblem
            fluid
            label="MeyGateway mandala — twelve seated eyes with transcendence tags"
            tags={coverTags}
          />
        </div>
      </div>
      <CutTicks />
    </section>
  );
}
