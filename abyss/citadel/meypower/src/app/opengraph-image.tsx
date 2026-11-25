import { ImageResponse } from "next/og";

export const alt =
  "MeyPower Academy — superhero life coaching for kids 7–14 and adults 18–45 in Bellville";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F6F3EA",
          color: "#0A0A0A",
          padding: "66px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "72px",
              height: "72px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#0A0A0A",
              color: "#F9C440",
              borderRadius: "999px",
              fontSize: "40px",
              fontWeight: 800,
            }}
          >
            M
          </div>
          <div style={{ fontSize: "40px", fontWeight: 800, letterSpacing: "-0.03em" }}>
            MeyPower Academy
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "22px",
            maxWidth: "980px",
          }}
        >
          <div
            style={{
              fontSize: "78px",
              fontWeight: 800,
              lineHeight: 0.95,
              letterSpacing: "-0.05em",
            }}
          >
            Every kid has a superpower. Some just need a room to find it.
          </div>
          <div style={{ fontSize: "28px", color: "#4A4640" }}>
            One-to-one superhero life coaching · Parent-first
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "4px solid #0A0A0A",
            paddingTop: "18px",
            fontSize: "26px",
            fontWeight: 600,
          }}
        >
          <span>Kids 7–14 · Adults 18–45</span>
          <span>Bellville, Cape Town</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
