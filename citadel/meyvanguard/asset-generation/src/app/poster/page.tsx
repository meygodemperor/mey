"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  MeyInspiration,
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
import "./poster.css";

export default function PosterPage() {
  // Save-as-PDF names the file after the document title.
  useEffect(() => {
    const prev = document.title;
    document.title = "MeyVanguard — Vote Poster";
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
        <header className="poster-no-print relative z-10 border-b border-line bg-surface/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-3" aria-label="Back to asset generation">
              <span className="block w-8">
                <MeyVanguardEye fluid motion="off" glow={false} />
              </span>
              <MeyWordmark className="text-lg" glow="logo" />
            </Link>
            <ExportMenu filename="MeyVanguard - Vote Poster" pngTargets={[".poster-sheet"]} />
          </div>
        </header>
      )}
      footer={() => (
        <footer className="poster-no-print relative z-10 border-t border-line px-6 py-8 text-center">
          <p className="text-xs text-text-muted">
            MeyVanguard · {MEYVANGUARD_TAGLINE} · meyvanguard.com
          </p>
        </footer>
      )}
    >
      <div className="poster-no-print relative z-10 mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <MeyTablet brand="vanguard">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-caption)]">
            MeyVanguard · 600 × 900mm · IEC-compliant
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold">Vote poster</h1>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Print at <strong className="text-text">exact 600 × 900mm, colour, no scaling</strong>.
            Main lettering clears the 50mm minimum.
          </p>
        </MeyTablet>
      </div>

      <div className="poster-stage relative z-10">
        <figure className="poster-figure">
          <div className="poster-fit">
            <div className="poster-sheet" role="document" aria-label="MeyVanguard vote poster">
            <MeyVanguardPaper />
            <div className="poster-content">
              <div className="poster-qr">
                <MeyQR
                  url="https://meyvanguard.com"
                  brand="vanguard"
                  fg="#ffffff"
                  plaque="none"
                  accent="#ff0066"
                  pupil="#0a0208"
                  sigilModules={15}
                  size={520}
                />
                <span className="poster-qr-caption">meyvanguard.com</span>
              </div>

              <div className="poster-title">
                <MeyMasterTitle brand="vanguard" qr={false} />
              </div>

              <div className="poster-pose">
                <MeyPose />
              </div>

              <div className="poster-vote">
                <span>Vote</span>
                <span>Hero</span>
              </div>
            </div>
          </div>
          </div>
          <figcaption>Vote poster — 600 × 900mm</figcaption>
        </figure>
      </div>
    </MeyInspiration>
  );
}
