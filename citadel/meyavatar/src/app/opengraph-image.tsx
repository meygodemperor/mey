import { ImageResponse } from "next/og";
import { FESTIVAL, FESTIVAL_DAY } from "@/lib/festival";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name} — ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The share card. Built from the same facts as the page: no text is typed
 * twice, and a date change moves the card with it.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: 64,
          background: "#faf8f6",
          color: "#1a0b0b",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", width: 26, height: 26, background: "#ff4400" }} />
          <div
            style={{
              display: "flex",
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: 6,
              textTransform: "uppercase",
            }}
          >
            MeyAvatar
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div
            style={{
              display: "flex",
              fontSize: 96,
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: -2,
              textTransform: "uppercase",
            }}
          >
            Superhero
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 96,
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: -2,
              textTransform: "uppercase",
              color: "#ff4400",
            }}
          >
            Festival
          </div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 30, color: "#6b5c57" }}>
            {FESTIVAL_DAY.line} · {FESTIVAL.venue.label}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            borderTop: "4px solid #1a0b0b",
            paddingTop: 22,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
            <div style={{ display: "flex", fontSize: 64, fontWeight: 800, color: "#ff4400" }}>
              {FESTIVAL_DAY.day}
            </div>
            <div style={{ display: "flex", fontSize: 32, fontWeight: 700, letterSpacing: 2 }}>
              {FESTIVAL_DAY.month} {FESTIVAL_DAY.year}
            </div>
            <div style={{ display: "flex", fontSize: 26, color: "#6b5c57" }}>
              {FESTIVAL_DAY.range} · {FESTIVAL.venue.label}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 4,
              textTransform: "uppercase",
            }}
          >
            Superhero Festival
          </div>
        </div>
      </div>
    ),
    size,
  );
}
