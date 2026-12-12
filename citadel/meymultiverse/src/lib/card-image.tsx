/**
 * Hero card PNG — an engraved orbital plate rendered server-side with
 * next/og (ImageResponse/satori; inline styles only, no CSS vars).
 * Portrait centred in eccentric rings, one tick per bought rank on the
 * outer ring, derived totals along the foot rule.
 */
import { ImageResponse } from "next/og";
import type { ComposerTotals } from "./composer";

export interface CardImageData {
  workspaceName: string;
  heroName: string;
  alias: string;
  statusFlag: string;
  totals: ComposerTotals;
  plate: string;
}

const BG = "#101c2c";
const SURFACE = "#182a42";
const INK = "#e8eef4";
const MUTED = "#a9b8c8";
const BRASS = "#c9a45c";
const TEAL = "#3aa99b";

export function renderCardPng(data: CardImageData) {
  const cx = 240;
  const cy = 240;
  const ticks: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const totalRanks = data.totals.lines.reduce((n, l) => n + l.tierIndex + 1, 0);
  for (let i = 0; i < totalRanks; i += 1) {
    const a = (i / Math.max(1, totalRanks)) * Math.PI * 2 - Math.PI / 2;
    ticks.push({
      x1: cx + Math.cos(a) * 178,
      y1: cy + Math.sin(a) * 178,
      x2: cx + Math.cos(a) * 204,
      y2: cy + Math.sin(a) * 204,
    });
  }
  const degreeTicks: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let d = 0; d < 360; d += 15) {
    const a = (d * Math.PI) / 180;
    degreeTicks.push({
      x1: cx + Math.cos(a) * 178,
      y1: cy + Math.sin(a) * 178,
      x2: cx + Math.cos(a) * (d % 45 === 0 ? 192 : 186),
      y2: cy + Math.sin(a) * (d % 45 === 0 ? 192 : 186),
    });
  }

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: BG,
          color: INK,
          fontFamily: "sans-serif",
          padding: 44,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            height: "100%",
            border: `3px solid ${BRASS}`,
            padding: 28,
            boxSizing: "border-box",
            background: SURFACE,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 17, letterSpacing: 5, color: BRASS, textTransform: "uppercase" }}>
            <span>{data.plate}</span>
            <span style={{ color: TEAL }}>MeyMultiverse</span>
          </div>

          <div style={{ display: "flex", justifyContent: "center", marginTop: 18 }}>
            <svg width={480} height={480} viewBox="0 0 480 480">
              <circle cx={cx} cy={cy} r={206} fill="none" stroke={BRASS} strokeWidth={2} />
              <circle cx={cx} cy={cy} r={178} fill="none" stroke={MUTED} strokeWidth={1} opacity={0.55} />
              <circle cx={cx} cy={cy} r={120} fill="none" stroke={TEAL} strokeWidth={1.5} opacity={0.8} />
              <circle cx={cx} cy={cy} r={64} fill="none" stroke={BRASS} strokeWidth={1} opacity={0.7} />
              {degreeTicks.map((t, i) => (
                <line key={`d${i}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={MUTED} strokeWidth={1} opacity={0.6} />
              ))}
              {ticks.map((t, i) => (
                <line key={`t${i}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={BRASS} strokeWidth={5} />
              ))}
              <circle cx={cx} cy={cy} r={9} fill={BRASS} />
            </svg>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 6 }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 56, lineHeight: 1.05, textAlign: "center" }}>{data.heroName}</div>
            {data.alias ? (
              <div style={{ fontSize: 20, letterSpacing: 6, color: TEAL, textTransform: "uppercase", marginTop: 10 }}>{data.alias}</div>
            ) : null}
            <div style={{ fontSize: 15, letterSpacing: 4, color: MUTED, textTransform: "uppercase", marginTop: 8 }}>{data.statusFlag}</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 26 }}>
            {data.totals.lines.length === 0 ? (
              <div style={{ fontSize: 17, color: MUTED }}>No powers bought yet.</div>
            ) : (
              data.totals.lines.map((line) => (
                <div key={line.powerId} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 19 }}>
                  <span style={{ display: "flex", gap: 4 }}>
                    {Array.from({ length: line.tierIndex + 1 }).map((_, i) => (
                      <span key={i} style={{ width: 11, height: 11, background: BRASS }} />
                    ))}
                  </span>
                  <span style={{ flex: 1 }}>{line.powerName}</span>
                  <span style={{ color: MUTED }}>{line.tierLabel}</span>
                  <span style={{ fontFamily: "monospace", color: BRASS }}>+{line.cost} PTS</span>
                </div>
              ))
            )}
          </div>

          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", borderTop: `2px solid ${BRASS}`, paddingTop: 16, fontFamily: "monospace" }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 13, letterSpacing: 3, color: MUTED }}>POOL</span>
              <span style={{ fontSize: 30, color: INK }}>{data.totals.pool} PTS</span>
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 13, letterSpacing: 3, color: MUTED }}>SPENT</span>
              <span style={{ fontSize: 30, color: INK }}>{data.totals.spent} PTS</span>
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 13, letterSpacing: 3, color: MUTED }}>REMAINING</span>
              <span style={{ fontSize: 30, color: BRASS }}>{data.totals.remaining} PTS</span>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 13, letterSpacing: 3, color: MUTED, textTransform: "uppercase" }}>
            <span>{data.workspaceName}</span>
            <span>Orbital plate</span>
          </div>
        </div>
      </div>
    ),
    { width: 750, height: 1050 },
  );
}
