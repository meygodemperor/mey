"use client";

import { useEffect, useState } from "react";
import { MeyEye } from "@meymatrix/ui";
import { getCult, MEY_CULTS } from "@meymatrix/ui/meycult";
import { AssetPage } from "@/components/assets/AssetPage";
import { MeyCultFlyerSheet } from "@/components/assets/MeyCultFlyerSheet";
import { generateRaffleCode } from "@/components/assets/raffle";
import "./flyer.css";

interface Ticket {
  code: string;
  cult: string;
}

export default function MeyCultFlyerPage() {
  const [cultId, setCultId] = useState("illuminati");
  const [code, setCode] = useState("");
  const [bw, setBw] = useState(false);

  // Bulk print.
  const [bulkOpen, setBulkOpen] = useState(false);
  const [perCult, setPerCult] = useState(0);
  const [tickets, setTickets] = useState<Ticket[]>([]);

  // Mint a preview code on the client (avoids SSR/hydration mismatch).
  useEffect(() => {
    setCode(generateRaffleCode(getCult(cultId).name));
  }, [cultId]);

  // Once the batch renders, send it to the printer.
  useEffect(() => {
    if (tickets.length === 0) return;
    const id = window.setTimeout(() => window.print(), 500);
    return () => window.clearTimeout(id);
  }, [tickets]);

  const cult = getCult(cultId);
  const total = perCult * MEY_CULTS.length;

  /** MeyCult is discontinued and its ledger is gone — codes are minted
   * locally, printed, and handed over to be registered later by hand. */
  function printTickets() {
    const minted: Ticket[] = [];
    for (const c of MEY_CULTS) {
      for (let i = 0; i < perCult; i++) minted.push({ code: generateRaffleCode(c.name), cult: c.id });
    }
    setTickets(minted);
  }

  const codesText = tickets.map((t) => `${t.code}\t${t.cult}`).join("\n");

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(codesText);
    } catch {
      /* clipboard unavailable */
    }
  }

  const controls = (
    <>
      <div className="cultsel">
        <span className="cultsel__label">Golden ticket · pick the cult</span>
        <div className="cultsel__row">
          {MEY_CULTS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="cultsel__eye"
              data-active={c.id === cultId}
              onClick={() => setCultId(c.id)}
              title={c.name}
              aria-pressed={c.id === cultId}
            >
              <MeyEye element={c.element} emblem glow={false} fluid />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="cultsel__regen"
          onClick={() => setCode(generateRaffleCode(cult.name))}
        >
          Regenerate code
        </button>
      </div>

      <div className="bulkprint">
        <button type="button" className="bulkprint__toggle" onClick={() => setBulkOpen((v) => !v)}>
          {bulkOpen ? "Close bulk print" : "Bulk print"}
        </button>
        {bulkOpen && (
          <div className="bulkprint__body">
            <label className="bulkprint__row">
              <span className="bulkprint__name">Copies per cult</span>
              <input
                type="number"
                min={0}
                value={perCult}
                onChange={(e) => setPerCult(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                aria-label="Copies per cult"
              />
            </label>
            <p className="bulkprint__hint">× each of the 7 cults</p>
            <div className="bulkprint__foot">
              <span>
                {total} ticket{total === 1 ? "" : "s"} · {total} A4 page{total === 1 ? "" : "s"}
              </span>
              <button
                type="button"
                className="bulkprint__go"
                disabled={total === 0}
                onClick={printTickets}
              >
                Print tickets
              </button>
            </div>
            {tickets.length > 0 && (
              <div className="bulkprint__codes">
                <p>
                  {tickets.length} code{tickets.length === 1 ? "" : "s"} — copy &amp; register later:
                </p>
                <textarea
                  readOnly
                  rows={5}
                  value={codesText}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="Ticket codes"
                />
                <button type="button" className="bulkprint__copy" onClick={copyCodes}>
                  Copy codes
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );

  return (
    <div data-mey-bulk={tickets.length > 0 ? "true" : "false"}>
      <AssetPage
        filename={`MeyCult - Golden Ticket - ${cult.name}`}
        label="MeyCult early-access flyer"
        sheetClassName="flyer-sheet--meycult"
        controls={controls}
        bw={bw}
        onBwChange={setBw}
      >
        <MeyCultFlyerSheet cult={cult} code={code} />
      </AssetPage>

      {tickets.length > 0 && (
        <div className="bulk-print">
          {tickets.map((t) => (
            <div className="bulk-print__page" key={t.code}>
              <div className="asset-sheet flyer-sheet--meycult" data-mey-bw={bw ? "true" : undefined}>
                <div className="asset-sheet__content">
                  <MeyCultFlyerSheet cult={getCult(t.cult)} code={t.code} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
