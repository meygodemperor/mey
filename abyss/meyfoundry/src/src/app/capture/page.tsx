"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import PlaCanvas from "@/components/pla/PlaCanvas";

/**
 * Poster capture studio (dev-only, not linked in the site).
 *
 * Headless SwiftShader kills GLB contexts, so posters are captured in a
 * REAL browser: open /capture, pick a preset (or Capture all), PNGs
 * download automatically — drop them into public/posters/ with the shown
 * filenames. The homepage shows them by default while the live 3D loads.
 */
export const PRESETS = [
  { model: "/models/popular/qKICY6xla2.glb", color: "#ff3b30", file: "qKICY6xla2-ff3b30.png" },
  { model: "/models/popular/qKICY6xla2.glb", color: "#ff9500", file: "qKICY6xla2-ff9500.png" },
  { model: "/models/popular/Kr4kr7OCCQ.glb", color: "#ffcc02", file: "Kr4kr7OCCQ-ffcc02.png" },
  { model: "/models/popular/VBvzjFIYws.glb", color: "#4cd964", file: "VBvzjFIYws-4cd964.png" },
  { model: "/models/popular/50sLsNkFOa.glb", color: "#5ac8fa", file: "50sLsNkFOa-5ac8fa.png" },
  { model: "/models/popular/7img3RnfCzZ.glb", color: "#5856d6", file: "7img3RnfCzZ-5856d6.png" },
];

function CaptureStage() {
  const params = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const queryModel = params.get("model");
  const queryColor = params.get("color");
  const preset = PRESETS[index % PRESETS.length];
  const model = queryModel ?? preset.model;
  const color = queryColor ?? preset.color;
  const file = `${model.split("/").pop()?.replace(".glb", "")}-${color.replace("#", "")}.png`;

  const download = () => {
    const canvas = document.querySelector("#capture-stage canvas");
    if (!(canvas instanceof HTMLCanvasElement)) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = file;
    a.click();
  };

  useEffect(() => {
    if (!auto || !mounted) return;
    const t = setTimeout(() => {
      download();
      setIndex((i) => {
        if (i + 1 >= PRESETS.length) {
          setAuto(false);
          return i;
        }
        return i + 1;
      });
    }, 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, mounted, index]);

  if (!mounted) return null;
  return (
    <>
      <style>{`html body { background: transparent !important; }
        .mesh-pulse, .blueprint-grid, .corner-glow { display: none !important; }`}</style>
      <div style={{ padding: 16, fontFamily: "monospace", color: "#fff" }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          {PRESETS.map((p, i) => (
            <button
              key={p.file}
              onClick={() => {
                setAuto(false);
                setIndex(i);
              }}
              style={{
                padding: "6px 10px",
                borderRadius: 8,
                border: index === i ? "2px solid #fff" : "1px solid #555",
                background: "#222",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              {p.file}
            </button>
          ))}
          <button
            onClick={download}
            style={{ padding: "6px 12px", borderRadius: 8, background: "#7c3aed", color: "#fff", cursor: "pointer", border: "none" }}
          >
            Download PNG
          </button>
          <button
            onClick={() => {
              setIndex(0);
              setAuto(true);
            }}
            style={{ padding: "6px 12px", borderRadius: 8, background: "#cc00ff", color: "#fff", cursor: "pointer", border: "none" }}
          >
            {auto ? "Capturing…" : "Capture all"}
          </button>
        </div>
        <p style={{ fontSize: 12, opacity: 0.7 }}>Save downloads as public/posters/{file}</p>
      </div>
      <div id="capture-stage" style={{ width: 1000, height: 1000, background: "#0a0a0f" }}>
        <PlaCanvas
          seed={0}
          color={color}
          modelUrl={model}
          fx
          opaque
          safe
          onCreated={(s) => {
            (window as unknown as { __r3f?: unknown }).__r3f = s;
          }}
        />
      </div>
    </>
  );
}

export default function CapturePage() {
  return (
    <Suspense>
      <CaptureStage />
    </Suspense>
  );
}
