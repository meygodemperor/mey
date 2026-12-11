import type { CSSProperties } from "react";
import type { MeyCoreElement } from "../elements";
import { emblemSpec } from "../emblems/index";

/**
 * MeyOgCard — the 1200×630 social-share card, rendered from explicit
 * colors (satori/ImageResponse has no CSS vars or classes — inline
 * styles only). Use inside a Next `opengraph-image.tsx`:
 *
 *   import { ImageResponse } from "next/og";
 *   import { MeyOgCard } from "@meymatrix/ui/og";
 *   export default function Image() {
 *     return new ImageResponse(<MeyOgCard title="…" element="sun" />, { width: 1200, height: 630 });
 *   }
 *
 * Colors are explicit props on purpose: pull them from your pack's
 * tokens when you wire the route (bg/ink/accent), so the card always
 * matches the bound theme.
 */
export interface MeyOgCardProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  element?: MeyCoreElement;
  bg?: string;
  ink?: string;
  accent?: string;
  style?: CSSProperties;
}

export function MeyOgCard({
  title,
  subtitle,
  eyebrow,
  element = "sun",
  bg = "#0a1428",
  ink = "#e8eefc",
  accent = "#ff9e2c",
  style,
}: MeyOgCardProps) {
  const spec = emblemSpec(element);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: bg,
        color: ink,
        fontFamily: "system-ui, sans-serif",
        padding: "64px 80px",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 230,
          height: 230,
          borderRadius: 115,
          border: `3px solid ${accent}`,
          marginBottom: 44,
        }}
      >
        <svg viewBox={spec.viewBox} width={170} height={170}>
          <path d={spec.shape} fill={accent} />
          <path d={spec.eye} fill={ink} />
          <circle cx={spec.pupil.cx} cy={spec.pupil.cy} r={spec.pupil.r} fill={bg} />
        </svg>
      </div>
      {eyebrow ? (
        <div style={{ fontSize: 24, letterSpacing: 6, textTransform: "uppercase", color: accent, marginBottom: 18, display: "flex" }}>
          {eyebrow}
        </div>
      ) : null}
      <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, textAlign: "center", display: "flex" }}>{title}</div>
      {subtitle ? (
        <div style={{ fontSize: 30, opacity: 0.75, marginTop: 22, textAlign: "center", display: "flex" }}>{subtitle}</div>
      ) : null}
    </div>
  );
}
