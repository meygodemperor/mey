"use client";

import type { CSSProperties } from "react";
import {
  MeyEye,
  MeyEyeTag,
  MeyGateway,
  MeyGlyphFrieze,
  MeyTag,
  MeyWordmark,
  elementAccent,
  useMeyElement,
  useMeyMode,
  type MeyGatewayElement,
} from "@meymatrix/ui";
import { MeyChiselLayers } from "@meymatrix/ui/wordmark";
import type { CoverEnterprise } from "./enterprises";

/**
 * MeyGateway book-cover paste-ups — two A4-landscape sheets of two A5 panels,
 * each panel carrying a 1cm-inset solid cut box. One-sided: every panel is
 * cut out and pasted onto the covered book, so there is no duplex mirroring.
 *
 * Sheet A (outsides): front = the $1B headline over the tagless mandala over
 * the way lockup; back = the mandala with its twelve bottom tags, alone.
 * Sheet B (insides): the twelve enterprises in canonical order, six per
 * panel — eye, name, Mission, Vision (no Seeding, no pitch).
 *
 * Voice: structure resolves the ambient site element (no `element` props on
 * tags/friezes), identity stays explicit where the data names the eye —
 * enterprise eyes/wordmarks, the `way` lockup, and the sun-voiced bottom
 * tags, which is how the /transcend board skins them.
 */

/** Bottom tag per gateway seat — the daily transcendence, done every day.
 * Kept as a local copy, mirroring meyavatar and meycrucifix. */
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

/** Slim kicker head — inner panels only. The outer panels carry no chrome:
 * the billion, the mandala and the lockup stand alone in the cut box. */
function PanelHead({ kicker, meta }: { kicker: string; meta?: string }) {
  const ambient = useMeyElement();
  return (
    <div className="gwc-head">
      <div className="gwc-head__row">
        <MeyTag>{kicker}</MeyTag>
        {meta ? <span className="gwc-meta">{meta}</span> : null}
      </div>
      <MeyGlyphFrieze
        count={5}
        size={14}
        random
        color={ambient ? elementAccent(ambient) : undefined}
        className="gwc-head__mark"
      />
    </div>
  );
}

/** Corner crop ticks for one panel's cut box — foreground ink (borders),
 * never backgrounds, so they survive physical print. */
function CutTicks() {
  return (
    <div className="gwc-ticks" aria-hidden="true">
      <i className="gwc-ticks__tl" />
      <i className="gwc-ticks__tr" />
      <i className="gwc-ticks__bl" />
      <i className="gwc-ticks__br" />
    </div>
  );
}

/** The way lockup, rendered directly — byte-identical to the live
 * MeyGateway mark (prefix + chisel extrusion + face), instead of resolving
 * through the element registry, which the reset left returning the generic
 * "MeyWay" fallback. Cover-scoped: the kit registry is someone else's fix. */
function CoverWayLockup() {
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
export function CoverFrontPanel() {
  return (
    <section className="gwc-panel gwc-front" aria-label="MeyGateway book cover — front outer">
      <div className="gwc-cut">
        <div className="gwc-billion" role="img" aria-label="One billion dollars">
          <svg viewBox="0 12 1200 150" aria-hidden="true" focusable="false">
            <text x="600" y="145" textAnchor="middle">
              <tspan className="gwc-billion__solid">$</tspan>1<tspan className="gwc-billion__comma">,</tspan>000
              <tspan className="gwc-billion__comma">,</tspan>000
              <tspan className="gwc-billion__comma">,</tspan>000
            </text>
          </svg>
        </div>

        <div className="gwc-mandala">
          <MeyGateway emblem fluid label="MeyGateway mandala — twelve seated eyes" />
        </div>

        <div className="gwc-lockup">
          <CoverWayLockup />
        </div>
      </div>
      <CutTicks />
    </section>
  );
}

/** Back outer: the mandala with its twelve bottom tags — nothing else. */
export function CoverBackPanel() {
  return (
    <section className="gwc-panel gwc-back" aria-label="MeyGateway book cover — back outer">
      <div className="gwc-cut">
        <div className="gwc-mandala gwc-mandala--tagged">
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

/** One inner panel: six enterprises — eye, name, Mission, Vision each. */
export function CoverEnterprisesPanel({
  enterprises,
  range,
  startSide = "left",
}: {
  enterprises: [CoverEnterprise, CoverEnterprise, CoverEnterprise, CoverEnterprise, CoverEnterprise, CoverEnterprise];
  range: string;
  startSide?: "left" | "right";
}) {
  return (
    <section className="gwc-panel gwc-inside" aria-label={`MeyGateway enterprises ${range}`}>
      <div className="gwc-cut">
        <PanelHead kicker="The Twelve" meta={range} />

        <div className="gwc-blocks">
          {enterprises.map((enterprise, index) => {
            // Side eye, alternating down the panel from the starting side —
            // the two inner panels start on opposite flanks.
            const side = (index + (startSide === "right" ? 1 : 0)) % 2 === 0 ? "left" : "right";
            return (
              <div
                key={enterprise.element}
                className="gwc-block"
                data-side={side}
              >
                <div
                  className="gwc-block__side"
                  data-element={enterprise.element}
                  aria-hidden="true"
                >
                  <MeyEye element={enterprise.element} emblem crop fluid />
                </div>

                <div className="gwc-block__main">
                  <div className="gwc-block__name">
                    <MeyWordmark element={enterprise.element} name={enterprise.suffix} />
                  </div>

                  <div className="gwc-block__line">
                    <span className="gwc-label">Mission</span>
                    <p>{enterprise.mission}</p>
                  </div>

                  <div className="gwc-block__line">
                    <span className="gwc-label">Vision</span>
                    <p>{enterprise.vision}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <CutTicks />
    </section>
  );
}
