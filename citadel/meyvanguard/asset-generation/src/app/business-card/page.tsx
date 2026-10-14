"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  MeyBrandName,
  MeyInspiration,
  MeyMandala,
  MeyMasterTitle,
  MeyPose,
  MeyQR,
  MeyTablet,
} from "@meygod/core";
import {
  MEYVANGUARD_CONFIG,
  MEYVANGUARD_TAGLINE,
  MeyVanguardEye,
  MeyVanguardPaper,
  MeyWordmark,
} from "@meyvanguard/core";
import ExportMenu from "../../components/ExportMenu";
import "../sheet.css";
import "./business-card.css";

export default function BusinessCardPage() {
  // Save-as-PDF names the file after the document title.
  useEffect(() => {
    const prev = document.title;
    document.title = "MeyVanguard — Business Card";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <MeyInspiration
      config={MEYVANGUARD_CONFIG}
      floatingCustomize={false}
      showCustomizeTab={false}
      nav={() => (
        <header className="biz-no-print relative z-10 border-b border-line bg-surface/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-3" aria-label="Back to asset generation">
              <span className="block w-8">
                <MeyVanguardEye fluid motion="off" glow={false} />
              </span>
              <MeyWordmark className="text-lg" glow="logo" />
            </Link>
            <ExportMenu filename="MeyVanguard - Business Card" pngTargets={[".biz-card"]} />
          </div>
        </header>
      )}
      footer={() => (
        <footer className="biz-no-print relative z-10 border-t border-line px-6 py-8 text-center">
          <p className="text-xs text-text-muted">
            MeyVanguard · {MEYVANGUARD_TAGLINE} · meyvanguard.com
          </p>
        </footer>
      )}
    >
      <div className="biz-no-print relative z-10 mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <MeyTablet brand="vanguard">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-caption)]">
            MeyVanguard · 85 × 60mm · front + back
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold">Business card</h1>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Print at <strong className="text-text">exact 85 × 60mm, colour, no scaling</strong>.
            Front prints first, back second — what you see is what prints.
          </p>
        </MeyTablet>
      </div>

      <div className="biz-stage relative z-10">
        {/* FRONT */}
        <figure className="biz-figure">
          <div className="biz-card" role="document" aria-label="Business card front">
            <MeyVanguardPaper />
            <div className="biz-content biz-front">
              <div className="biz-front-left">
                <MeyMasterTitle brand="vanguard" size="card" qr={false} />
              </div>
              <div className="biz-photo">
                <MeyPose />
                <div className="biz-front-qr">
                  <MeyQR
                    url="https://meyvanguard.com"
                    brand="vanguard"
                    fg="#ffffff"
                    plaque="none"
                    accent="#ff0066"
                    pupil="#0a0208"
                    sigilModules={9}
                    size={64}
                  />
                </div>
              </div>
            </div>
          </div>
          <figcaption>Front</figcaption>
        </figure>

        {/* BACK */}
        <figure className="biz-figure">
          <div className="biz-card" role="document" aria-label="Business card back">
            <MeyVanguardPaper />
            <div className="biz-content biz-back">
              <div className="biz-mandala">
                <MeyMandala eyesOnly center="god" sticker={false} motion="off" fluid />
              </div>
              <div className="biz-top-right">
                <div className="biz-qr">
                  <MeyQR
                    url="https://meygod.com"
                    brand="god"
                    fg="#ffffff"
                    plaque="none"
                    accent="#ff0606"
                    pupil="#0a0208"
                    sigilModules={9}
                    size={125}
                  />
                </div>
                <MeyBrandName className="biz-role" />
              </div>
              <div className="biz-details">
                <div className="biz-fact">
                  <span className="biz-fact-label">Phone Number:</span>
                  <span className="biz-fact-value">+27728125697</span>
                </div>
                <div className="biz-fact">
                  <span className="biz-fact-label">Email:</span>
                  <span className="biz-fact-value">annekin@meygod.com</span>
                </div>
                <p className="biz-name">Annekin Meyburgh</p>
              </div>
            </div>
          </div>
          <figcaption>Back</figcaption>
        </figure>
      </div>
    </MeyInspiration>
  );
}
