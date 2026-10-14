"use client";

import { useEffect } from "react";
import Link from "next/link";
import { MeyInspiration, MeyTablet } from "@meygod/core";
import { MEYVANGUARD_CONFIG, MeyVanguardEye, MeyWordmark } from "@meyvanguard/core";
import ExportMenu from "./ExportMenu";
import Pamphlet from "./Pamphlet";
import { PAMPHLET_COPY, PAMPHLET_LANGS, type PamphletLang } from "../lib/pamphlet-copy";
import "../app/pamphlet/pamphlet.css";

export interface PamphletRouteProps {
  lang: PamphletLang;
  press?: boolean;
}

/**
 * PamphletRoute — the shared shell for /pamphlet, /pamphlet/af, /pamphlet/xh
 * and /pamphlet/press. Holds screen-only chrome (toolbar, intro, language rail)
 * and the printable document itself.
 */
export default function PamphletRoute({ lang, press = false }: PamphletRouteProps) {
  const c = PAMPHLET_COPY[lang];
  const title = `MeyVanguard — Pamphlet (${c.langLabel})${press ? " · Press" : ""}`;
  const filename = `MeyVanguard - Pamphlet (${c.lang.toUpperCase()})${press ? " press" : ""}`;

  useEffect(() => {
    const prev = document.title;
    document.title = title;
    return () => {
      document.title = prev;
    };
  }, [title]);

  return (
    <MeyInspiration
      config={MEYVANGUARD_CONFIG}
      floatingCustomize={false}
      showCustomizeTab={false}
      nav={() => (
        <header className="pam-no-print relative z-10 border-b border-line bg-surface/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-3" aria-label="Back to asset generation">
              <span className="block w-8">
                <MeyVanguardEye fluid motion="off" glow={false} />
              </span>
              <MeyWordmark className="text-lg" glow="logo" />
            </Link>
            <nav className="flex items-center gap-1" aria-label="Pamphlet language">
              {PAMPHLET_LANGS.map((l) => (
                <Link
                  key={l}
                  href={
                    press
                      ? `/pamphlet/press${l === "en" ? "" : `/${l}`}`
                      : l === "en"
                        ? "/pamphlet"
                        : `/pamphlet/${l}`
                  }
                  className={`rounded px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] ${
                    l === lang ? "text-[var(--color-accent)]" : "text-text-muted hover:text-text"
                  }`}
                >
                  {PAMPHLET_COPY[l].langLabel}
                </Link>
              ))}
              <span aria-hidden="true" className="px-1 text-text-muted/40">
                |
              </span>
              <Link
                href={
                  press
                    ? lang === "en"
                      ? "/pamphlet"
                      : `/pamphlet/${lang}`
                    : lang === "en"
                      ? "/pamphlet/press"
                      : `/pamphlet/press/${lang}`
                }
                className="rounded px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-text-muted hover:text-text"
              >
                {press ? "Marks off" : "Marks on"}
              </Link>
            </nav>
            <ExportMenu filename={filename} pngTargets={[".pam-art"]} />
          </div>
        </header>
      )}
      footer={() => (
        <footer className="pam-no-print relative z-10 border-t border-line px-6 py-8 text-center">
          <p className="text-xs text-text-muted">
            MeyVanguard · Pamphlet · {c.langLabel} · meyvanguard.com
          </p>
        </footer>
      )}
    >
      <div className="pam-no-print relative z-10 mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <MeyTablet brand="vanguard">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-caption)]">
            MeyVanguard · DL tri-fold · 297 × 210mm + 3mm bleed
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold">
            {press ? "Pamphlet — press file" : "The pamphlet"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            {press ? (
              <>
                Trim + 3mm bleed with crop and fold marks on a 321 × 234mm page.
                Use <strong className="text-text">Export → PDF</strong> for the press file;
                it prints at actual size, colour, no scaling.
              </>
            ) : (
              <>
                Print at <strong className="text-text">actual size, no scaling, duplex, flip on the short edge</strong>.
                Fold the right panel in first, then the left. Available in English, Afrikaans and isiXhosa.
                Turn <strong className="text-text">Marks on</strong> for a crop-mark press file.
              </>
            )}
          </p>
        </MeyTablet>
      </div>

      <div className="pam-stage relative z-10">
        <Pamphlet lang={lang} press={press} />
      </div>
    </MeyInspiration>
  );
}
