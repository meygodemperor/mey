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
import "./wallpaper-desktop.css";

export default function DesktopWallpaperPage() {
  // Save-as-PDF names the file after the document title.
  useEffect(() => {
    const prev = document.title;
    document.title = "MeyVanguard — Desktop Wallpaper";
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
        <header className="dwall-no-print relative z-10 border-b border-line bg-surface/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-3" aria-label="Back to asset generation">
              <span className="block w-8">
                <MeyVanguardEye fluid motion="off" glow={false} />
              </span>
              <MeyWordmark className="text-lg" glow="logo" />
            </Link>
            <ExportMenu
              filename="MeyVanguard - Desktop Wallpaper"
              pngTargets={[".dwall-sheet"]}
            />
          </div>
        </header>
      )}
      footer={() => (
        <footer className="dwall-no-print relative z-10 border-t border-line px-6 py-8 text-center">
          <p className="text-xs text-text-muted">
            MeyVanguard · {MEYVANGUARD_TAGLINE} · meyvanguard.com
          </p>
        </footer>
      )}
    >
      <div className="dwall-no-print relative z-10 mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <MeyTablet brand="vanguard">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-caption)]">
            MeyVanguard · 1920 × 1080 · Desktop
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold">Desktop wallpaper</h1>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Export a <strong className="text-text">PNG at 100%</strong> for an exact
            1920 × 1080 wallpaper. The top stays clear for desktop widgets.
          </p>
        </MeyTablet>
      </div>

      <div className="dwall-stage relative z-10">
        <figure className="dwall-figure">
          <div className="dwall-fit">
            <div className="dwall-sheet" role="document" aria-label="MeyVanguard desktop wallpaper">
              <MeyVanguardPaper />
              <div className="dwall-content">
                <div className="dwall-qr">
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
                  <span className="dwall-qr-caption">meyvanguard.com</span>
                </div>

                <div className="dwall-title">
                  <MeyMasterTitle brand="vanguard" qr={false} />
                </div>

                <div className="dwall-pose">
                  <MeyPose />
                </div>

                <div className="dwall-vote">
                  <span>Vote</span>
                  <span>Hero</span>
                </div>
              </div>
            </div>
          </div>
          <figcaption>Desktop wallpaper — 1920 × 1080</figcaption>
        </figure>
      </div>
    </MeyInspiration>
  );
}
