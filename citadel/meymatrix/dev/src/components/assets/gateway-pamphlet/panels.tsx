"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import {
  MeyCard,
  MeyDivider,
  MeyEye,
  MeyGateway,
  MeyGlyphFrieze,
  MeyQR,
  MeyTag,
  MeyWordmark,
  elementAccent,
  useMeyElement,
  type MeyCoreElement,
} from "@meymatrix/ui";
import { SITE } from "@gateway/lib/site";
import type { Enterprise } from "@gateway/lib/enterprises";
import { GodEmperorName } from "@gateway/components/brand/GodEmperorName";

/**
 * MeyGateway tri-fold pamphlet — Z-fold (accordion), A4 landscape, two faces
 * of three 99mm panels.
 *
 * Voice: every Mey* here resolves the ambient site element (no `element`
 * props on structure — cards, tags, dividers, QR eyes), so the pamphlet
 * follows meymatrix/dev's variable site element. Identity stays explicit
 * only where the data names the eye: each enterprise keeps its own
 * eye/glyph/wordmark (the fire/sun/way canon lockups ignore `name`, so an
 * ambient enterprise wordmark would print the wrong name), and the cover
 * keeps the `way` lockup — that IS the MeyGateway name.
 *
 * Imposition (read the comment on the page before re-ordering): Face A is the
 * outer face `[inside-4 | inside-2 | cover]`, Face B the inner face
 * `[inside-1 | inside-3 | about]` — mirrored for book-style duplex reloads
 * (see the page).
 */

/** The campaign's PayPal destination — same account as the site, but Rand.
 * Kept short (no `item_name`) so the code stays at 53 modules and scans. */
const PAYPAL_URL =
  "https://www.paypal.com/cgi-bin/webscr?cmd=_donations&business=willmeyburgh%40gmail.com&currency_code=ZAR";

/** Panel header: kicker tag left, optional meta right — and the divider's
 * 5-glyph frieze overlaid dead-centre on the panel (not centred in the gap).
 * Same glyphs, same size as the divider mark; the hairlines are gone. */
function PanelHead({ kicker, meta }: { kicker: string; meta?: string }) {
  const ambient = useMeyElement();
  return (
    <div className="gwp-head">
      <div className="gwp-head__row">
        <MeyTag>{kicker}</MeyTag>
        {meta ? <span className="gwp-meta">{meta}</span> : null}
      </div>
      <MeyGlyphFrieze
        count={5}
        size={14}
        random
        color={ambient ? elementAccent(ambient) : undefined}
        className="gwp-head__mark"
      />
    </div>
  );
}

/** Panel foot: the element-voiced divider only — no text, no extra strip. */
function PanelFoot() {
  return (
    <div className="gwp-foot" aria-hidden="true">
      <MeyDivider className="gwp-rule" />
    </div>
  );
}

function PamphletQr({
  url,
  element,
  caption,
  scale = 1,
}: {
  url: string;
  element: MeyCoreElement;
  caption: string;
  scale?: number;
}) {
  return (
    <div className="gwp-qr">
      <div className="gwp-qr-frame">
        <MeyQR
          url={url}
          element={element}
          eye={
            <span className="gwp-qr-eye">
              <MeyEye element={element} emblem crop fluid />
            </span>
          }
          plaque={null}
          sigilModules={15}
          style="standard"
          size={94}
          eyeScale={scale}
        />
      </div>
      <span className="gwp-qr-caption">{caption}</span>
    </div>
  );
}

/** Front cover: mandala, lockup, lede, the three QRs. */
export function PamphletCoverPanel() {
  return (
    <section className="gwp-panel gwp-cover" aria-label="MeyGateway — front cover">
      <PanelHead kicker="MeyGateway" />

      <div className="gwp-mandala">
        <MeyGateway emblem fluid label="MeyGateway mandala — twelve seated eyes" />
      </div>

      <div className="gwp-lockup">
        <MeyWordmark element="way" />
      </div>

      <p className="gwp-lede">{SITE.hero.lede}</p>

      <div className="gwp-qrs">
        <PamphletQr url={SITE.url} element="wheel" caption="meygateway.meygod.com" scale={0.8} />
        <PamphletQr url={SITE.discordUrl} element="tree" caption="Join the Discord" />
        <PamphletQr url={PAYPAL_URL} element="sun" caption="Scan to pay · PayPal" />
      </div>

      <PanelFoot />
    </section>
  );
}

/** Back cover: the founder portrait and the testimony. */
export function PamphletAboutPanel() {
  return (
    <section className="gwp-panel gwp-about" aria-label="MeyGateway — about">
      <PanelHead kicker="About Me" />

      <Image
        className="gwp-portrait"
        src="/personal-bw.jpg"
        alt="GodEmperor, founder of MeyGateway"
        width={960}
        height={1280}
        priority
      />

      <h1 className="gwp-name">
        <GodEmperorName className="gwp-godemperor" />
      </h1>

      <p className="gwp-quote">{SITE.about.quote}</p>

      <PanelFoot />
    </section>
  );
}

/** One inside panel: three enterprises, mission/vision/seeding/pitch each.
 * `startSide` sets which flank the first card's eye sits on, so the two
 * panels sharing a face start on opposite sides. */
export function PamphletEnterprisePanel({
  enterprises,
  range,
  startSide = "left",
}: {
  enterprises: [Enterprise, Enterprise, Enterprise];
  range: string;
  startSide?: "left" | "right";
}) {
  return (
    <section className="gwp-panel gwp-inside" aria-label={`MeyGateway enterprises ${range}`}>
      <PanelHead kicker="The Twelve" meta={range} />

      <div className="gwp-blocks">
        {enterprises.map((enterprise, index) => {
          // Side eye, alternating down the panel from the starting side.
          const side = (index + (startSide === "right" ? 1 : 0)) % 2 === 0 ? "left" : "right";
          return (
            <MeyCard
              key={enterprise.element}
              className="gwp-block"
              data-side={side}
              style={{ "--card-pad": "2.5mm", "--card-radius": "2mm" } as CSSProperties}
            >
              <div className="gwp-block__top">
                <div
                  className="gwp-block__side"
                  data-element={enterprise.element}
                  aria-hidden="true"
                >
                  <MeyEye element={enterprise.element} emblem crop fluid />
                </div>

                <div className="gwp-block__main">
                  <div className="gwp-block__name">
                    <MeyWordmark element={enterprise.element} name={enterprise.suffix} />
                  </div>

                  <div className="gwp-block__line">
                    <span className="gwp-label">Mission</span>
                    <p>{enterprise.mission}</p>
                  </div>

                  <div className="gwp-block__line">
                    <span className="gwp-label">Vision</span>
                    <p>{enterprise.vision}</p>
                  </div>

                  <div className="gwp-block__line gwp-block__reward">
                    <span className="gwp-label">Seeding</span>
                    <p>{enterprise.seedingReward}</p>
                  </div>
                </div>
              </div>

              <p className="gwp-block__pitch">{enterprise.pitch}</p>
            </MeyCard>
          );
        })}
      </div>

      <PanelFoot />
    </section>
  );
}
