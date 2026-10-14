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
import "./wallpaper-vote.css";

export default function VoteWallpaperPage() {
  // Save-as-PDF names the file after the document title.
  useEffect(() => {
    const prev = document.title;
    document.title = "MeyVanguard — Vote Wallpaper";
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
        <header className="wall-no-print relative z-10 border-b border-line bg-surface/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-3" aria-label="Back to asset generation">
              <span className="block w-8">
                <MeyVanguardEye fluid motion="off" glow={false} />
              </span>
              <MeyWordmark className="text-lg" glow="logo" />
            </Link>
            <ExportMenu
              filename="MeyVanguard - Vote Wallpaper"
              pngTargets={[".wall-sheet"]}
            />
          </div>
        </header>
      )}
      footer={() => (
        <footer className="wall-no-print relative z-10 border-t border-line px-6 py-8 text-center">
          <p className="text-xs text-text-muted">
            MeyVanguard · {MEYVANGUARD_TAGLINE} · meyvanguard.com
          </p>
        </footer>
      )}
    >
      <div className="wall-no-print relative z-10 mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <MeyTablet brand="vanguard">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-caption)]">
            MeyVanguard · 1170 × 2532 · iPhone
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold">Vote wallpaper</h1>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Export a <strong className="text-text">PNG at 100%</strong> for an exact
            1170 × 2532 wallpaper. The top stays clear for the lock-screen clock.
          </p>
        </MeyTablet>
      </div>

      <div className="wall-stage relative z-10">
        <figure className="wall-figure">
          <div className="wall-fit">
            <div className="wall-sheet" role="document" aria-label="MeyVanguard vote wallpaper">
              <MeyVanguardPaper />
              <div className="wall-content">
                <div className="wall-qr">
                  <MeyQR
                    url="https://meyvanguard.com"
                    brand="vanguard"
                    fg="#ffffff"
                    plaque="none"
                    accent="#ff0066"
                    pupil="#0a0208"
                    sigilModules={15}
                    size={300}
                  />
                  <span className="wall-qr-caption">meyvanguard.com</span>
                </div>

                <div className="wall-title">
                  <MeyMasterTitle brand="vanguard" qr={false} />
                </div>

                <div className="wall-pose">
                  <MeyPose />
                </div>

                <div className="wall-vote">
                  <span>Vote</span>
                  <span>Hero</span>
                </div>
              </div>
            </div>
          </div>
          <figcaption>Vote wallpaper — 1170 × 2532</figcaption>
        </figure>
      </div>
    </MeyInspiration>
  );
}
