"use client";

import { Fragment } from "react";
import { MeyQR } from "@meygod/core";
import { MeyVanguardEye, MeyVanguardPaper, MeyWordmark } from "@meyvanguard/core";
import { PAMPHLET_COPY, type PamphletCopy } from "../lib/pamphlet-copy";

/** Split a string on the brand name and render every occurrence as the lockup. */
function BrandText({ text, className }: { text: string; className?: string }) {
  const parts = text.split("MeyVanguard");
  return (
    <span className={className}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part}
          {i < parts.length - 1 && <MeyWordmark className="pam-mark" glow="none" />}
        </Fragment>
      ))}
    </span>
  );
}

function PanelHead({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <header className="pam-head">
      <p className="pam-eyebrow">{eyebrow}</p>
      <h2 className="pam-h2">{title}</h2>
      <span className="pam-hairline" aria-hidden="true" />
    </header>
  );
}

/** Crop + fold marks for the press variant (page coords, outside the artwork). */
function PressMarks() {
  return (
    <div className="pam-marks" aria-hidden="true">
      {/* crop — vertical ticks at the trim sides, in top/bottom margins */}
      <span className="pam-mark pam-mark--crop pam-mark--v" style={{ left: "12mm", top: "3mm" }} />
      <span className="pam-mark pam-mark--crop pam-mark--v" style={{ left: "309mm", top: "3mm" }} />
      <span className="pam-mark pam-mark--crop pam-mark--v" style={{ left: "12mm", top: "226mm" }} />
      <span className="pam-mark pam-mark--crop pam-mark--v" style={{ left: "309mm", top: "226mm" }} />
      {/* crop — horizontal ticks at the trim top/bottom, in left/right margins */}
      <span className="pam-mark pam-mark--crop pam-mark--h" style={{ left: "3mm", top: "12mm" }} />
      <span className="pam-mark pam-mark--crop pam-mark--h" style={{ left: "3mm", top: "222mm" }} />
      <span className="pam-mark pam-mark--crop pam-mark--h" style={{ left: "313mm", top: "12mm" }} />
      <span className="pam-mark pam-mark--crop pam-mark--h" style={{ left: "313mm", top: "222mm" }} />
      {/* fold ticks — at panel joints (trim 100 / 197 + 12mm art origin) */}
      <span className="pam-mark pam-mark--fold pam-mark--v" style={{ left: "112mm", top: "3mm" }} />
      <span className="pam-mark pam-mark--fold pam-mark--v" style={{ left: "209mm", top: "3mm" }} />
      <span className="pam-mark pam-mark--fold pam-mark--v" style={{ left: "112mm", top: "226mm" }} />
      <span className="pam-mark pam-mark--fold pam-mark--v" style={{ left: "209mm", top: "226mm" }} />
    </div>
  );
}

/** One sheet: the dark artwork (trim + bleed) plus an optional white press margin. */
function Sheet({ children, press = false }: { children: React.ReactNode; press?: boolean }) {
  return (
    <section className="pam-sheet">
      <div className="pam-art">
        <MeyVanguardPaper effects={["march", "sweep", "horizon", "spots", "assembly", "grain"]} />
        <div className="pam-sheet-inner">{children}</div>
      </div>
      {press && <PressMarks />}
    </section>
  );
}

export interface PamphletProps {
  lang: PamphletCopy["lang"];
  /** Press mode draws crop + fold marks and widens the page by the mark margin. */
  press?: boolean;
}

/**
 * MeyVanguard pamphlet — one DL tri-fold, six panels, dark ground both sides.
 *
 * Sheet 1 (outside, roll fold): Back panel · flap · front cover.
 * Sheet 2 (inside): the founding values · how the machine works · what it costs.
 *
 * Geometry: trim 297×210mm + 3mm bleed = 303×216mm. Panels 100 / 97 / 100mm so
 * the inner flap tucks without buckling. See pamphlet.css.
 */
export default function Pamphlet({ lang, press = false }: PamphletProps) {
  const c = PAMPHLET_COPY[lang];

  return (
    <div className={`pam-doc${press ? " pam-doc--press" : ""}`} data-lang={c.lang}>
      {/* ---------- Sheet 1 — outside ---------- */}
      <Sheet press={press}>
        {/* Back panel — least read */}
        <article className="pam-panel pam-x1 pam-back">
          <div className="pam-back-top">
            <div className="pam-qr">
              <MeyQR
                url="https://meyvanguard.com"
                brand="vanguard"
                fg="#ffffff"
                plaque="none"
                accent="#ff0066"
                pupil="#0a0208"
                sigilModules={15}
                size={240}
              />
            </div>
            <p className="pam-qr-caption">{c.back.web}</p>
          </div>

          <PanelHead eyebrow={c.langLabel} title={c.back.joinTitle} />
          <ol className="pam-steps">
            {c.back.joinSteps.map((s, i) => (
              <li key={i}>
                <span className="pam-step-n">{String(i + 1).padStart(2, "0")}</span>
                <span className="pam-step-t">
                  <BrandText text={s} />
                </span>
              </li>
            ))}
          </ol>

          <div className="pam-contact">
            <p className="pam-eyebrow">{c.back.contactTitle}</p>
            <p className="pam-contact-line">{c.back.email}</p>
          </div>

          <footer className="pam-imprint">
            <p>{c.back.imprintPrinter}</p>
            <p>{c.back.imprintPublisher}</p>
            <p className="pam-abbrev">{c.back.abbrev}</p>
          </footer>
        </article>

        {/* Flap — first thing seen when opened */}
        <article className="pam-panel pam-x2 pam-flap">
          <MeyVanguardEye size={140} className="pam-flap-eye" motion="off" gaze={false} glow={false} />
          <h1 className="pam-flap-h1">{c.flap.headline}</h1>
          <p className="pam-body">
            <BrandText text={c.flap.body} />
          </p>
          <p className="pam-pull">{c.flap.pull}</p>
        </article>

        {/* Front cover */}
        <article className="pam-panel pam-x3 pam-cover">
          <MeyVanguardEye size={200} className="pam-cover-eye" motion="off" gaze={false} glow={false} />
          <p className="pam-cover-eyebrow">{c.cover.eyebrow}</p>
          <p className="pam-cover-creed">
            <BrandText text={c.cover.creed} />
          </p>
          <div className="pam-cover-mark">
            <MeyWordmark className="pam-cover-wordmark" glow="hero" />
          </div>
          <p className="pam-cover-hook">{c.cover.hook}</p>
          <p className="pam-cover-abbrev">{c.back.abbrev}</p>
        </article>

        <span className="pam-fold pam-fold--1" aria-hidden="true" />
        <span className="pam-fold pam-fold--2" aria-hidden="true" />
      </Sheet>

      {/* ---------- Sheet 2 — inside ---------- */}
      <Sheet press={press}>
        {/* Left — the values */}
        <article className="pam-panel pam-i1">
          <PanelHead eyebrow={c.values.eyebrow} title={c.values.title} />
          <p className="pam-intro">{c.values.intro}</p>
          <ul className="pam-values">
            {c.values.items.map((v) => (
              <li key={v.n}>
                <span className="pam-value-n">{v.n}</span>
                <span className="pam-value-text">
                  <strong>{v.title}</strong>
                  <em>{v.body}</em>
                </span>
              </li>
            ))}
          </ul>
        </article>

        {/* Middle — the machine */}
        <article className="pam-panel pam-i2">
          <PanelHead eyebrow={c.machine.eyebrow} title={c.machine.title} />
          <p className="pam-intro">{c.machine.intro}</p>
          <ol className="pam-machine">
            {c.machine.steps.map((s) => (
              <li key={s.n}>
                <span className="pam-machine-n">{s.n}</span>
                <span className="pam-machine-body">
                  <strong>{s.title}</strong>
                  <BrandText text={s.body} />
                </span>
              </li>
            ))}
          </ol>
          <p className="pam-note">{c.machine.note}</p>
        </article>

        {/* Right — what it costs / join */}
        <article className="pam-panel pam-i3 pam-join">
          <PanelHead eyebrow={c.join.eyebrow} title={c.join.title} />
          <p className="pam-intro">{c.join.intro}</p>
          <ul className="pam-rights">
            {c.join.rights.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>

          <div className="pam-milestones">
            <p className="pam-eyebrow">{c.join.milestonesTitle}</p>
            <ol>
              {c.join.milestones.map((m) => (
                <li key={m.year}>
                  <span className="pam-mile-year">{m.year}</span>
                  <span className="pam-mile-title">{m.title}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="pam-cta">
            <p className="pam-cta-head">{c.join.cta}</p>
            <p className="pam-cta-line">{c.join.ctaLine}</p>
          </div>
        </article>

        <span className="pam-fold pam-fold--1" aria-hidden="true" />
        <span className="pam-fold pam-fold--2" aria-hidden="true" />
      </Sheet>
    </div>
  );
}
