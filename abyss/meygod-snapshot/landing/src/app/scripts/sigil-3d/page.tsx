"use client";

import { useRef, useState } from "react";
import SigilExportCanvas from "@/app/sigil-3d-export/SigilExportCanvas";

const SIZES = [1024, 1500, 2000, 3000, 4000];

export default function Sigil3DPage() {
  const [size, setSize] = useState(3000);
  const [custom, setCustom] = useState("");
  const [rotY, setRotY] = useState(0);
  const [rotX, setRotX] = useState(0);
  const [zoom, setZoom] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  const effectiveSize = custom ? parseInt(custom, 10) || size : size;

  const handleSave = () => {
    const canvas = document.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) {
      alert("Canvas not ready yet — wait for the sigil to appear");
      return;
    }
    try {
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `meygod-sigil-3d-${effectiveSize}-y${rotY}x${rotX}z${zoom}.png`;
      a.click();
    } catch (e) {
      alert(`Save failed: ${e}`);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0d0303", color: "#ffe2e2", padding: 24 }}>
      <h1 style={{ fontFamily: "var(--font-heading)", fontSize: 28, marginBottom: 8 }}>Sigil 3D — Front Export</h1>
      <p style={{ fontFamily: "var(--font-body)", color: "rgba(255,226,226,0.55)", marginBottom: 16, maxWidth: 720 }}>
        Exact same three.js as <code>/festival/countdown</code> — front-facing, transparent, Bloom + glow + sparkles. Choose size, preview, then Save.
      </p>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
        {SIZES.map((s) => (
          <button
            key={s}
            onClick={() => {
              setSize(s);
              setCustom("");
            }}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: `2px solid ${effectiveSize === s && !custom ? "#ff0606" : "#2a1515"}`,
              background: effectiveSize === s && !custom ? "rgba(255,6,6,0.15)" : "rgba(0,0,0,0.3)",
              color: "#ffe2e2",
              fontFamily: "var(--font-body)",
              cursor: "pointer",
            }}
          >
            {s}×{s}
          </button>
        ))}
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontFamily: "var(--font-body)", fontSize: 14 }}>
          custom
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="e.g. 2500"
            style={{
              width: 90,
              padding: "8px 10px",
              borderRadius: 8,
              border: "2px solid #2a1515",
              background: "rgba(0,0,0,0.3)",
              color: "#ffe2e2",
            }}
          />
        </label>
        <button
          onClick={handleSave}
          style={{
            marginLeft: 8,
            padding: "10px 18px",
            borderRadius: 10,
            border: "2px solid #ff0606",
            background: "linear-gradient(90deg, #a01010, #620808)",
            color: "white",
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 0 20px rgba(255,6,6,0.3)",
          }}
        >
          Save PNG (transparent)
        </button>
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", marginBottom: 16, fontFamily: "var(--font-body)", fontSize: 13 }}>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Yaw {rotY}°
          <input type="range" min={-180} max={180} value={rotY} onChange={(e) => setRotY(parseInt(e.target.value, 10))} style={{ width: 160, accentColor: "#ff0606" }} />
        </label>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Pitch {rotX}°
          <input type="range" min={-45} max={45} value={rotX} onChange={(e) => setRotX(parseInt(e.target.value, 10))} style={{ width: 140, accentColor: "#ff0606" }} />
        </label>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Zoom {zoom.toFixed(2)}×
          <input type="range" min={0.5} max={2} step={0.05} value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} style={{ width: 140, accentColor: "#ff0606" }} />
        </label>
        <button
          onClick={() => {
            setRotY(0);
            setRotX(0);
            setZoom(1);
          }}
          style={{
            padding: "6px 12px",
            borderRadius: 8,
            border: "1px solid #2a1515",
            background: "rgba(0,0,0,0.3)",
            color: "#ffe2e2",
            cursor: "pointer",
          }}
        >
          Reset front
        </button>
      </div>

      <div
        ref={containerRef}
        style={{
          width: effectiveSize,
          height: effectiveSize,
          maxWidth: "none",
          aspectRatio: "1 / 1",
          background: "transparent",
          border: "2px dashed rgba(255,6,6,0.18)",
          borderRadius: 12,
          overflow: "auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ width: effectiveSize, height: effectiveSize, flexShrink: 0 }}>
          <SigilExportCanvas rotY={rotY} rotX={rotX} zoom={zoom} dpr={1} />
        </div>
      </div>

      <p style={{ marginTop: 12, fontFamily: "var(--font-mono)", fontSize: 12, color: "rgba(255,226,226,0.55)" }}>
        Tip: set size to 3000 for flyer front (10″ at 300dpi). Preview is 1:1 — download is exact WebGL buffer (preserveDrawingBuffer) with alpha + Bloom. Background stays transparent.
      </p>
    </div>
  );
}
