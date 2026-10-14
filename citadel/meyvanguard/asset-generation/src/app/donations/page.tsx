"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  MeyInspiration,
  MeyLedger,
  MeyQR,
  MeyTablet,
  MeyTagBox,
} from "@meygod/core";
import ExportMenu from "../../components/ExportMenu";
import {
  MEYVANGUARD_CONFIG,
  MEYVANGUARD_TAGLINE,
  MeyVanguardEye,
  MeyVanguardPaper,
  MeyWordmark,
} from "@meyvanguard/core";
import "../sheet.css";
import "./donations.css";

type RowMode = 10 | 12;

export default function DonationsPage() {
  const [rows, setRows] = useState<RowMode>(10);

  // Save-as-PDF names the file after the document title.
  useEffect(() => {
    const prev = document.title;
    document.title = "MeyVanguard — Donation Record";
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
        <header className="deed-no-print relative z-10 border-b border-line bg-surface/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-3" aria-label="Back to asset generation">
              <span className="block w-8">
                <MeyVanguardEye fluid motion="off" glow={false} />
              </span>
              <MeyWordmark className="text-lg" glow="logo" />
            </Link>
            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Rows per sheet"
                className="flex overflow-hidden rounded-lg border border-line"
              >
                {([10, 12] as RowMode[]).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRows(n)}
                    aria-pressed={rows === n}
                    className={`px-3 py-2 font-mono text-xs transition-colors ${
                      rows === n
                        ? "bg-accent font-bold text-white"
                        : "bg-surface text-text-muted hover:text-text"
                    }`}
                  >
                    {n} rows
                  </button>
                ))}
              </div>
              <ExportMenu filename="MeyVanguard - Donation Record" pngTargets={[".deed-sheet"]} />
            </div>
          </div>
        </header>
      )}
      footer={() => (
        <footer className="deed-no-print relative z-10 border-t border-line px-6 py-8 text-center">
          <p className="text-xs text-text-muted">
            MeyVanguard · {MEYVANGUARD_TAGLINE} · meyvanguard.com
          </p>
        </footer>
      )}
    >
      {/* Field instructions — screen only, never printed. */}
      <div className="deed-no-print relative z-10 mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <MeyTablet brand="vanguard">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-caption)]">
            MeyVanguard · Hero Fund
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold">
            Donation record — collection sheet
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Print this page on <strong className="text-text">A4 portrait, colour</strong>,
            one sheet per {rows} donors. Record full name, email and amount in
            black pen. Cash counted twice, recorded once — what you see is what
            prints.
          </p>
        </MeyTablet>
      </div>

      {/* The printable A4 poster sheet. */}
      <div className="deed-stage relative z-10">
        <div className={`deed-sheet ${rows === 12 ? "deed-rows-12" : "deed-rows-10"}`} role="document" aria-label="Donation record sheet">
          <MeyVanguardPaper />

          <div className="deed-content">
            <div className="deed-masthead deed-masthead--big">
              <span className="deed-qr" role="img" aria-label="QR code for meyvanguard.com">
                <MeyQR
                  url="https://meyvanguard.com"
                  brand="vanguard"
                  fg="#ffffff"
                  plaque="none"
                  accent="#ff0066"
                  pupil="#0a0208"
                  sigilModules={15}
                  size={128}
                />
                <span className="deed-qr-caption">meyvanguard.com</span>
              </span>
              <span className="deed-sigil">
                <MeyVanguardEye fluid motion="off" glow={false} />
              </span>
              <span className="deed-wordmark-wrap">
                <MeyTagBox brand="vanguard" color="red" size="sm" tint="#ff0066" className="deed-wake">
                  MEYVANGD
                </MeyTagBox>
                <MeyWordmark className="deed-wordmark" glow="none" />
              </span>
              <span className="deed-creed">{MEYVANGUARD_TAGLINE}</span>
            </div>
            <div className="deed-divider" aria-hidden="true" />

            <div className="deed-statute">
              <h1>Fuel the Mission</h1>
              <h2>Donation Record</h2>
              <p>
                Every cent powers a hero — received in hand, recorded in the open
              </p>
            </div>

            <div className="deed-ledger-wrap">
              <MeyLedger
                brand="vanguard"
                frame={false}
                hideNumbers={false}
                rowCount={rows}
                rowHeight={rows === 10 ? "14mm" : "11mm"}
                renderCell={(_row, col) =>
                  col === 2 ? <span className="deed-r">R</span> : undefined
                }
                columns={[
                  { label: "Full Name" },
                  { label: "Email", width: "58mm", cellClassName: "deed-id" },
                  { label: "Amount", width: "40mm", cellClassName: "deed-amount" },
                ]}
              />
            </div>

            <div className="deed-footer">
              <div className="deed-footer-row">
                <span className="deed-brandmark">
                  <MeyWordmark className="deed-brandmark-word" glow="none" />
                  <span className="deed-brandmark-mail">info@meyvanguard.com</span>
                </span>
                <MeyTagBox color="paper" size="sm" className="deed-page-tag">
                  Page _____ of _____
                </MeyTagBox>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MeyInspiration>
  );
}
