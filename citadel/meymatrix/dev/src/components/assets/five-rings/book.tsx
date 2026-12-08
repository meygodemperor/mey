"use client";

/**
 * The Book of Five Rings — handmade edition interior + cover.
 *
 * Pagination is measured, not guessed: a hidden probe (same width, same
 * classes, same font scope) records every block's real height, then packs
 * them into 124.5 x 191mm A5 content boxes. What you see is what the PDF
 * holds, because the PDF is a raster of exactly this DOM.
 *
 * Imposition: fronts hold odd folios [1,3], backs the matching evens
 * [2,4]. Print FRONTS one-sided, flip the stack along the long (top)
 * edge, print BACKS. Cut down the middle, stack by folio, bind.
 */

import { useEffect, useRef, useState } from "react";
import { MeyAxial, MeyEye, MeyEyeTag, MeyGlyph, SHARED_VIEW_BOX } from "@meymatrix/ui";
import { MeyAxialCards } from "@meymatrix/ui/axial";
import type { MeyCoreElement } from "@meymatrix/ui/elements";
import {
  FIVE_RINGS_ABOUT_MUSASHI,
  FIVE_RINGS_CHAPTERS,
  FIVE_RINGS_EYES,
  FIVE_RINGS_INTRO,
  FIVE_RINGS_INTRO_TITLE,
  type FiveRingsBlock,
} from "./text";

/* ------------------------------------------------------------------ */
/* flow model                                                          */
/* ------------------------------------------------------------------ */

export interface FrFlowBlock {
  kind: "p" | "h";
  text: string;
}

export interface FrChapterFlow {
  /** index into the flows array (0 = introduction) */
  fi: number;
  kicker: string;
  title: string;
  eyes: MeyCoreElement[];
  blocks: FrFlowBlock[];
}

const CHAPTER_NUMERALS = ["ONE", "TWO", "THREE", "FOUR", "FIVE"];

function toFlow(blocks: FiveRingsBlock[]): FrFlowBlock[] {
  return blocks.map((b) =>
    typeof b === "string" ? { kind: "p", text: b } : { kind: "h", text: b.h },
  );
}

export function fiveRingsFlows(): FrChapterFlow[] {
  const flows: FrChapterFlow[] = [
    {
      fi: 0,
      kicker: "Miyamoto Musashi · 1645",
      title: FIVE_RINGS_INTRO_TITLE,
      eyes: ["sun"],
      blocks: toFlow(FIVE_RINGS_INTRO),
    },
  ];
  FIVE_RINGS_CHAPTERS.forEach((c, i) => {
    flows.push({
      fi: i + 1,
      kicker: `Chapter ${CHAPTER_NUMERALS[i]}`,
      // Musashi's "Ground" book is the earth element's book
      title: c.book === "Ground" ? "The Earth Book" : c.title,
      eyes: (FIVE_RINGS_EYES[c.book] ?? ["sun"]) as MeyCoreElement[],
      blocks: toFlow(c.blocks),
    });
  });
  return flows;
}

/* ------------------------------------------------------------------ */
/* pages                                                               */
/* ------------------------------------------------------------------ */

export type FrPageKind = "half-title" | "blank" | "frontmatter" | "chapter" | "text";

export interface FrPage {
  kind: FrPageKind;
  /** folio (1-based A5 page number, blanks included) */
  folio: number;
  /** flows index; -1 when the page carries no chapter flow */
  flow: number;
  blocks: FrFlowBlock[];
  /** first block renders with a drop cap */
  dropCap: boolean;
}

export interface FrTocEntry {
  kicker: string;
  title: string;
  folio: number;
}

const MM = 96 / 25.4;
const CONTENT_H_MM = 191; // 13mm top margin + 191 content + 6mm bottom = 210
const FOOTER_RESERVE_MM = 10; // footer height + gap
const PARA_GAP_MM = 2.4;
const HEAD_TOP_MM = 4.5;
const HEAD_BOTTOM_MM = 2;

const TEXT_BUDGET = (CONTENT_H_MM - FOOTER_RESERVE_MM) * MM;

function words(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

function frameAspect(): string {
  const [, , w, h] = SHARED_VIEW_BOX.split(" ").map(Number);
  return `${w} / ${h}`;
}

interface Measurements {
  /** heights[fi][bi] — content height, px, margins excluded */
  heights: number[][];
  /** body line height, px */
  lineH: number;
  /** opener hero height, px, by flows index */
  heroH: number[];
}

function measure(probe: HTMLElement, flows: FrChapterFlow[]): Measurements {
  probe.innerHTML = "";
  const heights: number[][] = flows.map((flow) => {
    const row: number[] = [];
    flow.blocks.forEach((b) => {
      const el = document.createElement(b.kind === "h" ? "h3" : "p");
      el.className = b.kind === "h" ? "fr-head" : "fr-para";
      el.textContent = b.text;
      probe.appendChild(el);
      row.push(el.offsetHeight);
    });
    return row;
  });

  // opener hero per flow, with the real kicker + title (line count matters).
  // offsetHeight excludes margins, so the hero spans from the eyes' top to
  // the rule's bottom plus the hero's top padding and the rule's bottom
  // margin — exactly the space it occupies above the flowing text.
  const aspect = frameAspect();
  const heroH = flows.map((flow) => {
    const hero = document.createElement("div");
    hero.className = "fr-opener-hero";
    const duo = flow.eyes.length > 1;
    const eyeCls = duo ? "fr-opener-eye--duo" : "fr-opener-eye";
    hero.innerHTML =
      `<div class="fr-opener-eyes">` +
      flow.eyes.map(() => `<div class="${eyeCls}" style="aspect-ratio:${aspect}"></div>`).join("") +
      `</div><div class="fr-kicker"></div><div class="fr-chapter-title"></div><hr class="fr-title-rule" />`;
    (hero.querySelector(".fr-kicker") as HTMLElement).textContent = flow.kicker;
    (hero.querySelector(".fr-chapter-title") as HTMLElement).textContent = flow.title;
    probe.appendChild(hero);
    const eyesTop = (hero.querySelector(".fr-opener-eyes") as HTMLElement).getBoundingClientRect().top;
    const ruleEl = hero.querySelector(".fr-title-rule") as HTMLElement;
    const ruleBottom = ruleEl.getBoundingClientRect().bottom;
    const padTop = parseFloat(getComputedStyle(hero).paddingTop || "0");
    const ruleMb = parseFloat(getComputedStyle(ruleEl).marginBottom || "0");
    const h = ruleBottom - eyesTop + padTop + ruleMb;
    hero.remove();
    return h;
  });

  const sample = document.createElement("p");
  sample.className = "fr-para";
  sample.textContent = "x";
  probe.appendChild(sample);
  const lineH = parseFloat(getComputedStyle(sample).lineHeight || "18");

  // drop-cap variant of each flow's opening paragraph (openers lead with it)
  flows.forEach((flow, fi) => {
    if (flow.blocks[0]?.kind !== "p") return;
    const el = document.createElement("p");
    el.className = "fr-para fr-drop";
    el.textContent = flow.blocks[0].text;
    probe.appendChild(el);
    heights[fi][0] = el.offsetHeight;
    el.remove();
  });

  probe.innerHTML = "";

  return {
    heights,
    lineH: Number.isFinite(lineH) && lineH > 0 ? lineH : 18,
    heroH,
  };
}

/** Max leading words of `text` (as `cls`) fitting `budget` px. */
function fitWords(probe: HTMLElement, cls: string, text: string, budget: number): number {
  const all = words(text);
  if (all.length <= 1) return all.length;
  const el = document.createElement("p");
  el.className = cls;
  probe.appendChild(el);
  el.textContent = text;
  if (el.offsetHeight <= budget) {
    el.remove();
    return all.length;
  }
  const fits = (n: number) => {
    el.textContent = all.slice(0, n).join(" ");
    return el.offsetHeight <= budget;
  };
  let lo = 1;
  let hi = all.length - 1;
  let best = 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (fits(mid)) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  el.remove();
  return best;
}

function blockOuter(b: FrFlowBlock, h: number, firstOnPage: boolean): number {
  if (b.kind === "h") {
    return h + (firstOnPage ? 0 : HEAD_TOP_MM * MM) + HEAD_BOTTOM_MM * MM;
  }
  return h + PARA_GAP_MM * MM;
}

function paginate(
  probe: HTMLElement,
  flows: FrChapterFlow[],
  factor = 1,
): { pages: FrPage[]; toc: FrTocEntry[]; flows: FrChapterFlow[] } {
  const m = measure(probe, flows);
  const B = TEXT_BUDGET * factor;
  const pages: FrPage[] = [];
  const toc: FrTocEntry[] = [];
  const minFrag = 2 * m.lineH;

  const current = (): FrPage => pages[pages.length - 1];
  const blank = () =>
    pages.push({ kind: "blank", folio: 0, flow: -1, blocks: [], dropCap: false });
  /** Pad with a blank verso when the next folio would land on an even page. */
  const ensureOdd = () => {
    if (pages.length % 2 === 1) blank();
  };
  const newPage = (fi: number, isOpener: boolean) =>
    pages.push({
      kind: isOpener ? "chapter" : "text",
      folio: 0,
      flow: fi,
      blocks: [],
      dropCap: isOpener,
    });

  /** Flow one chapter's blocks across pages; the opener hero is already placed. */
  const flowBlocks = (fi: number, budget0: number, isOpener: boolean) => {
    const flow = flows[fi];
    let bi = 0;
    let budget = budget0;
    // On the opener the hero sits above, so the first block pays its full
    // top margin; on fresh pages the CSS zeroes a leading block's top
    // margin (`.fr-text > :first-child`), so the packer skips it too.
    let first = !isOpener;
    let guard = 20000;
    const measureAs = (cls: string, text: string): number => {
      const el = document.createElement("p");
      el.className = cls;
      el.textContent = text;
      probe.appendChild(el);
      const hh = el.offsetHeight;
      el.remove();
      return hh;
    };
    const measurePlain = (text: string): number => measureAs("fr-para", text);
    while (bi < flow.blocks.length) {
      if (--guard < 0) throw new Error(`Five Rings packer stalled at flow ${fi} block ${bi}.`);
      const b = flow.blocks[bi];
      const h = m.heights[fi][bi];
      const outer = blockOuter(b, h, first);
      if (b.kind === "h") {
        if (outer > budget + 0.5) {
          // heads never strand at the foot — break before them
          newPage(fi, false);
          budget = B;
          first = true;
          continue;
        }
        // keep with next: a head needs the start of its section below it
        const nb = flow.blocks[bi + 1];
        if (nb && nb.kind === "p") {
          const need = outer + Math.min(blockOuter(nb, m.heights[fi][bi + 1], false), minFrag + PARA_GAP_MM * MM);
          if (need > budget + 0.5 && outer <= B + 0.5) {
            newPage(fi, false);
            budget = B;
            first = true;
            continue;
          }
        }
        current().blocks.push(b);
        budget -= outer;
        first = false;
        bi += 1;
        continue;
      }
      if (outer <= budget + 0.5) {
        current().blocks.push(b);
        budget -= outer;
        first = false;
        bi += 1;
        continue;
      }
      // paragraph overflow: fragment when a fair piece fits here and a fair
      // piece remains; otherwise carry the whole paragraph over
      const drop = isOpener && bi === 0;
      const cls = drop ? "fr-para fr-drop" : "fr-para";
      const room = budget - PARA_GAP_MM * MM;
      const all = words(b.text);
      const take = room > minFrag ? fitWords(probe, cls, b.text, room) : 0;
      const carried = () => {
        // a drop-cap paragraph leaving its opener loses the drop cap
        if (drop) {
          m.heights[fi][bi] = measurePlain(b.text);
          isOpener = false;
        }
        // never strand a heading at the foot: pull it onto the new page
        // with the paragraph it introduces
        const page = current();
        const tail = page.blocks[page.blocks.length - 1];
        const stranded = tail && tail.kind === "h" ? page.blocks.pop()! : null;
        newPage(fi, false);
        budget = B;
        first = true;
        if (stranded) {
          current().blocks.push(stranded);
          budget -= blockOuter(stranded, measureAs("fr-head", stranded.text), true);
          first = false;
        }
      };
      if (take > 8 && take < all.length && measurePlain(all.slice(take).join(" ")) >= minFrag * 0.75) {
        current().blocks.push({ kind: "p", text: all.slice(0, take).join(" ") });
        flow.blocks[bi] = { kind: "p", text: all.slice(take).join(" ") };
        m.heights[fi][bi] = measurePlain(flow.blocks[bi].text);
        newPage(fi, false);
        budget = B;
        first = true;
        isOpener = false;
        continue;
      }
      carried();
    }
  };

  // front matter: half-title, blank verso, contents, blank verso
  pages.push({ kind: "half-title", folio: 0, flow: -1, blocks: [], dropCap: false });
  blank();
  pages.push({ kind: "frontmatter", folio: 0, flow: -1, blocks: [], dropCap: false });
  ensureOdd();

  flows.forEach((flow, fi) => {
    ensureOdd();
    newPage(fi, true);
    toc.push({ kicker: flow.kicker, title: flow.title, folio: 0 });
    flowBlocks(fi, B - m.heroH[fi], true);
  });

  // pad the book to a multiple of 4
  while (pages.length % 4 !== 0) blank();

  pages.forEach((p, i) => {
    p.folio = i + 1;
  });
  const openerFolio = new Map<number, number>();
  pages.forEach((p) => {
    if (p.kind === "chapter" && !openerFolio.has(p.flow)) openerFolio.set(p.flow, p.folio);
  });
  toc.forEach((t, i) => {
    t.folio = openerFolio.get(i) ?? 0;
  });

  return { pages, toc, flows };
}

/** Live-DOM overflow check: the preview is the truth the raster copies.
 * Returns folios whose text runs past its box (into the footer), flagged
 * with whether the packer owns the page (chapter/text) or not. */
export interface FrOverflow {
  folio: number;
  packed: boolean;
}

export function findOverflowingFolios(): FrOverflow[] {
  const bad: FrOverflow[] = [];
  document.querySelectorAll<HTMLElement>(".fr-stage [data-folio]").forEach((content) => {
    const text = content.querySelector<HTMLElement>(".fr-text");
    if (!text) return;
    if (text.scrollHeight > text.clientHeight + 1) {
      const folio = Number(content.getAttribute("data-folio"));
      const kind = content.getAttribute("data-kind");
      if (Number.isFinite(folio)) {
        bad.push({ folio, packed: kind === "chapter" || kind === "text" });
      }
    }
  });
  return bad.sort((a, b) => a.folio - b.folio);
}

/** Wait for the book faces to be truly in, so a late swap can't shift type
 * after measuring. Best-effort: times out after ~3s and proceeds anyway. */
async function waitForBookFonts(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    return;
  }
  const faces = ['700 20px Oswald', '600 12px Oswald', '400 10px "Space Grotesk"'];
  const t0 = performance.now();
  while (performance.now() - t0 < 3000) {
    try {
      if (faces.every((f) => document.fonts.check(f))) return;
    } catch {
      return;
    }
    await new Promise((r) => setTimeout(r, 120));
  }
}

/** Compose the book once fonts are ready and the probe can measure. */
export function useFiveRingsBook() {
  const probeRef = useRef<HTMLDivElement>(null);
  const [book, setBook] = useState<{ pages: FrPage[]; toc: FrTocEntry[]; flows: FrChapterFlow[] } | null>(null);
  const [verify, setVerify] = useState<{ rounds: number; bad: number[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await waitForBookFonts();
      const raf2 = () =>
        new Promise<void>((r) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(() => r())),
        );
      await raf2();
      if (cancelled || !probeRef.current) return;
      // Compose, render, then verify against the live DOM (the preview is
      // what the raster copies). If packed text runs past its box, tighten
      // the budget and re-compose — invariants hold every round, so this
      // always converges instead of overlapping.
      let factor = 1;
      for (let round = 0; ; round++) {
        const probe = probeRef.current;
        if (!probe || cancelled) return;
        setBook(paginate(probe, fiveRingsFlows(), factor));
        await raf2();
        if (cancelled) return;
        const bad = findOverflowingFolios();
        const packedBad = bad.filter((b) => b.packed).map((b) => b.folio);
        if (packedBad.length === 0) {
          setVerify({ rounds: round + 1, bad: bad.map((b) => b.folio) });
          return;
        }
        if (factor <= 0.9 || round >= 5) {
          setVerify({ rounds: round + 1, bad: packedBad });
          return;
        }
        factor = Math.max(0.9, factor - 0.03);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { book, probeRef, verify };
}

/* ------------------------------------------------------------------ */
/* components                                                          */
/* ------------------------------------------------------------------ */

export const FR_GLYPH_ORDER: MeyCoreElement[] = ["sun", "earth", "water", "fire", "air", "abyss", "sky"];

function FrFooter({ flow, folio }: { flow: FrChapterFlow | null; folio: number }) {
  const eyes = flow?.eyes ?? (["sun"] as MeyCoreElement[]);
  return (
    <div className="fr-footer" aria-hidden="true">
      {eyes.map((e) => (
        <MeyGlyph key={e} element={e} size={11} />
      ))}
      <span>{folio}</span>
      <span>{flow ? flow.title : "Contents"}</span>
    </div>
  );
}

function FrOpenerHero({ flow }: { flow: FrChapterFlow }) {
  return (
    <div className="fr-opener-hero">
      <div className="fr-opener-eyes">
        {flow.eyes.map((e) => (
          <div key={e} className={flow.eyes.length > 1 ? "fr-opener-eye--duo" : "fr-opener-eye"}>
            <MeyEye element={e} emblem fluid label={`The ${e} eye`} />
          </div>
        ))}
      </div>
      <div className="fr-kicker">{flow.kicker}</div>
      <div className="fr-chapter-title">{flow.title}</div>
      <hr className="fr-title-rule" />
    </div>
  );
}

function FrBlocks({ blocks, dropCap }: { blocks: FrFlowBlock[]; dropCap: boolean }) {
  return (
    <>
      {blocks.map((b, i) =>
        b.kind === "h" ? (
          <h3 key={i} className="fr-head">
            {b.text}
          </h3>
        ) : (
          <p key={i} className={dropCap && i === 0 ? "fr-para fr-drop" : "fr-para"}>
            {b.text}
          </p>
        ),
      )}
    </>
  );
}

function FrFrontmatter({ toc }: { toc: FrTocEntry[] }) {
  return (
    <>
      <p className="fr-edition-note">
        Set by hand from the Feedbooks edition of <em>The Book of Five Rings</em>. This volume
        follows the five books — Earth, Water, Fire, Wind and Void — each opening under its
        element&apos;s eye in black-and-white outline. Print the fronts file one-sided, flip the stack
        along the long edge, print the backs, cut down the middle and bind in folio order.
      </p>
      <h2 className="fr-toc-title">Contents</h2>
      {toc.map((t) => (
        <div key={t.title} className="fr-toc-row">
          <span>{t.title}</span>
          <span className="fr-toc-dots" aria-hidden="true" />
          <span className="fr-toc-folio">{t.folio > 0 ? t.folio : "…"}</span>
        </div>
      ))}
    </>
  );
}

export function FrPageFace({
  page,
  flows,
  toc,
}: {
  page: FrPage;
  flows: FrChapterFlow[];
  toc: FrTocEntry[];
}) {
  const flow = page.flow >= 0 ? (flows[page.flow] ?? null) : null;
  const showFooter =
    page.kind === "frontmatter" || ((page.kind === "chapter" || page.kind === "text") && flow != null);

  return (
    <>
      {page.kind === "text" && (
        <div className="fr-flare fr-page-flare" aria-hidden="true">
          <span className="fr-flare__rule" />
          {FR_GLYPH_ORDER.map((e) => (
            <MeyGlyph key={e} element={e} size={12} />
          ))}
          <span className="fr-flare__rule" />
        </div>
      )}
      <div className="fr-content" lang="en" data-folio={page.folio} data-kind={page.kind}>
      <div className="fr-text">
        {page.kind === "half-title" && (
          <div className="fr-halftitle">
            <div className="fr-halftitle-axial">
              <MeyAxialCards
                origin="sun"
                fluid
                label="Sun axial in glyphs — sun center, sky above, abyss below, the four elements diagonal"
                renderCard={(element) => <MeyGlyph element={element} fluid />}
              />
            </div>
            <h1>
              The Book of
              <br />
              Five Rings
            </h1>
            <div className="fr-halftitle-author">Miyamoto Musashi</div>
            <div className="fr-halftitle-sub">MEYEDITION</div>
          </div>
        )}
        {page.kind === "frontmatter" && <FrFrontmatter toc={toc} />}
        {page.kind === "chapter" && flow && (
          <>
            <FrOpenerHero flow={flow} />
            <FrBlocks blocks={page.blocks} dropCap={page.dropCap} />
          </>
        )}
        {page.kind === "text" && <FrBlocks blocks={page.blocks} dropCap={false} />}
      </div>
      {showFooter && <FrFooter flow={page.kind === "frontmatter" ? null : flow} folio={page.folio} />}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* cover                                                               */
/* ------------------------------------------------------------------ */

function FrCutTicks() {
  return (
    <div className="fr-ticks" aria-hidden="true">
      <i className="fr-ticks__tl" />
      <i className="fr-ticks__tr" />
      <i className="fr-ticks__bl" />
      <i className="fr-ticks__br" />
    </div>
  );
}

/** Front outer: the sun axial (all seven voices), the title, the writer. */
export function FiveRingsCoverFront() {
  return (
    <section className="fr-cover-panel fr-cover-front" aria-label="Five Rings — front cover">
      <div className="fr-cut">
        <div className="fr-cover-kicker">MEYEDITION</div>
        <div className="fr-cover-axial">
          <MeyAxial
            origin="sun"
            emblem
            fluid
            label="Sun axial — sun center, sky above, abyss below, the four elements diagonal"
          />
        </div>
        <div>
          <h1 className="fr-cover-title">
            The Book of
            <br />
            Five Rings
          </h1>
          <div className="fr-cover-author">Miyamoto Musashi</div>
        </div>
        <div className="fr-glyphrow" aria-hidden="true">
          {FR_GLYPH_ORDER.map((e) => (
            <MeyGlyph key={e} element={e} size={18} />
          ))}
        </div>
      </div>
      <FrCutTicks />
    </section>
  );
}

/** Back outer: the tagged sun axial over the writer's details. */
export function FiveRingsCoverBack() {
  return (
    <section className="fr-cover-panel fr-cover-back" aria-label="Five Rings — back cover">
      <div className="fr-cut">
        <div className="fr-flare" aria-hidden="true">
          <span className="fr-flare__rule" />
          {FR_GLYPH_ORDER.map((e) => (
            <MeyGlyph key={e} element={e} size={14} />
          ))}
          <span className="fr-flare__rule" />
        </div>
        <div className="fr-cover-axial fr-cover-axial--tagged">
          <MeyAxial
            origin="sun"
            emblem
            fluid
            label="Sun axial — every eye named: the four elements, void above and below, Miyamoto at the center"
            tags={(element) => ({
              bottomTag: (
                <MeyEyeTag element="sun" variant="ink" size="sm">
                  {element === "sun" ? "Miyamoto" : element === "sky" || element === "abyss" ? "Void" : element}
                </MeyEyeTag>
              ),
            })}
          />
        </div>
        <div className="fr-cover-bio">
          <h2>Miyamoto Musashi</h2>
          <p className="fr-about">{FIVE_RINGS_ABOUT_MUSASHI}</p>
        </div>
      </div>
      <FrCutTicks />
    </section>
  );
}
