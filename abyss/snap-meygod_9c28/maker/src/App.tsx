import { useEffect, useRef, useState } from "react";
import { BrandName, MatrixBackground, Sigil } from "@meygod/core";
import { MAKER_PRESETS } from "./lib/project";
import type { MakerLayer } from "./lib/project";
import { redoMaker, undoMaker, useMaker } from "./lib/store";
import { ensureMakerFonts, fontStatus, onFontStatus } from "./lib/fonts";
import { layerCanvas } from "./lib/glRegistry";
import { exportPNG, type MakerSidecar, type ThreeGrab } from "./lib/export";
import { MakerStage, snapshotStage } from "./components/Stage";

const PRESET_KEYS = Object.keys(MAKER_PRESETS);
const ADDABLE: MakerLayer["kind"][] = ["rain", "sigil", "sigil3d", "brandmark", "text", "quote"];

function FontDot() {
  const [s, setS] = useState(fontStatus());
  useEffect(() => {
    ensureMakerFonts();
    return onFontStatus(setS);
  }, []);
  const color = s === "ready" ? "#22c55e" : s === "failed" ? "#ff0606" : "#ffcc00";
  return (
    <span className="maker-label" title={`fonts: ${s}`} style={{ color }}>
      ● fonts {s}
    </span>
  );
}

function TopBar({ onExport }: { onExport: () => void }) {
  const doc = useMaker((s) => s.doc);
  const [note, setNote] = useState<string | null>(null);
  return (
    <header className="relative z-20 flex h-12 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur">
      <Sigil size={16} />
      <BrandName className="text-xl" />
      <span className="maker-label hidden sm:inline" style={{ color: "var(--color-accent)" }}>
        Maker
      </span>
      <span className="maker-label truncate">
        {doc.title} · {doc.preset} · {doc.canvas.w}×{doc.canvas.h}
      </span>
      <FontDot />
      {note && <span className="maker-label truncate text-accent">{note}</span>}
      <div className="ml-auto flex items-center gap-2">
        <button className="maker-btn" type="button" onClick={() => { undoMaker(); setNote(null); }}>
          Undo
        </button>
        <button className="maker-btn" type="button" onClick={() => { redoMaker(); setNote(null); }}>
          Redo
        </button>
        <button
          className="maker-btn"
          type="button"
          onClick={() => {
            onExport();
            setNote("exported ✓");
            setTimeout(() => setNote(null), 3000);
          }}
        >
          Export PNG
        </button>
      </div>
    </header>
  );
}

function LayersPanel() {
  const doc = useMaker((s) => s.doc);
  const selectedId = useMaker((s) => s.ui.selectedId);
  const select = useMaker((s) => s.select);
  const addLayer = useMaker((s) => s.addLayer);
  const removeLayer = useMaker((s) => s.removeLayer);
  const toggleVisible = useMaker((s) => s.toggleVisible);
  const toggleLocked = useMaker((s) => s.toggleLocked);
  return (
    <aside className="maker-panel relative z-10 flex w-60 shrink-0 flex-col gap-2 overflow-hidden p-3">
      <h2 className="maker-title text-sm">Layers</h2>
      <div className="flex flex-wrap gap-1">
        {ADDABLE.map((k) => (
          <button key={k} type="button" className="maker-btn" onClick={() => addLayer(k)}>
            +{k}
          </button>
        ))}
      </div>
      {doc.layers.length === 0 ? (
        <p className="text-xs leading-relaxed text-text-muted">
          No layers yet. Add rain, sigil, text, or quote — Brand pack first:
          logo → wallpaper → banner.
        </p>
      ) : (
        <ul className="flex flex-col gap-1 overflow-y-auto">
          {doc.layers.map((l) => (
            <li
              key={l.id}
              className={`flex items-center gap-1 rounded border px-2 py-1 font-mono text-[11px] ${
                selectedId === l.id ? "border-accent" : "border-line"
              }`}
            >
              <button type="button" className="flex-1 truncate text-left" onClick={() => select(l.id)}>
                {l.kind} · {l.name}
              </button>
              <button type="button" title="show/hide" onClick={() => toggleVisible(l.id)}>
                {l.visible ? "◉" : "○"}
              </button>
              <button type="button" title="lock" onClick={() => toggleLocked(l.id)}>
                {l.locked ? "🔒" : "🔓"}
              </button>
              <button type="button" title="delete" onClick={() => removeLayer(l.id)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto">
        <p className="maker-label">Rain charset</p>
        <p className="font-glyph text-lg text-accent">ॐमईवयकपसशजनब</p>
      </div>
    </aside>
  );
}

function Inspector() {
  const doc = useMaker((s) => s.doc);
  const selectedId = useMaker((s) => s.ui.selectedId);
  const patchLayer = useMaker((s) => s.patchLayer);
  const setPreset = useMaker((s) => s.setPreset);
  const setTitle = useMaker((s) => s.setTitle);
  const selected = doc.layers.find((l) => l.id === selectedId) ?? null;
  return (
    <aside className="maker-panel relative z-10 flex w-70 shrink-0 flex-col gap-3 overflow-hidden p-3">
      <h2 className="maker-title text-sm">Inspector</h2>
      <label className="flex flex-col gap-1">
        <span className="maker-label">Title</span>
        <input
          className="rounded border border-line bg-black/40 px-2 py-1 text-sm"
          value={doc.title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="maker-label">Preset</span>
        <select
          className="rounded border border-line bg-black/40 px-2 py-1 text-sm"
          value={doc.preset}
          onChange={(e) => setPreset(e.target.value)}
        >
          {PRESET_KEYS.map((k) => (
            <option key={k} value={k}>
              {k} · {MAKER_PRESETS[k].w}×{MAKER_PRESETS[k].h}
            </option>
          ))}
        </select>
      </label>
      {!selected ? (
        <p className="text-xs leading-relaxed text-text-muted">
          Select a layer to tune it. Every knob writes into{" "}
          <span className="font-mono">project.json</span> — the same file the
          MCP bridge edits.
        </p>
      ) : selected.kind === "rain" ? (
        <>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Seed · {selected.seed}</span>
            <input
              type="range"
              min={1}
              max={9999}
              value={selected.seed}
              onChange={(e) => patchLayer(selected.id, { seed: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Density · {selected.density.toFixed(2)}</span>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={selected.density}
              onChange={(e) => patchLayer(selected.id, { density: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Speed · {selected.speed.toFixed(2)}</span>
            <input
              type="range"
              min={0.2}
              max={3}
              step={0.1}
              value={selected.speed}
              onChange={(e) => patchLayer(selected.id, { speed: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
        </>
      ) : selected.kind === "brandmark" ? (
        <>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Mey size · {selected.meySize}</span>
            <input
              type="range"
              min={24}
              max={320}
              value={selected.meySize}
              onChange={(e) => patchLayer(selected.id, { meySize: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">GOD size · {selected.godSize}</span>
            <input
              type="range"
              min={24}
              max={320}
              value={selected.godSize}
              onChange={(e) => patchLayer(selected.id, { godSize: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">GOD gap · {selected.godDx}</span>
            <input
              type="range"
              min={0}
              max={80}
              value={selected.godDx}
              onChange={(e) => patchLayer(selected.id, { godDx: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Mey color</span>
            <input
              type="color"
              value={selected.meyColor}
              onChange={(e) => patchLayer(selected.id, { meyColor: e.target.value } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">GOD color</span>
            <input
              type="color"
              value={selected.godColor}
              onChange={(e) => patchLayer(selected.id, { godColor: e.target.value } as Partial<MakerLayer>)}
            />
          </label>
        </>
      ) : selected.kind === "sigil3d" ? (
        <>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Size · {selected.size}</span>
            <input
              type="range"
              min={64}
              max={1600}
              value={selected.size}
              onChange={(e) => patchLayer(selected.id, { size: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Tilt · {selected.tilt}°</span>
            <input
              type="range"
              min={0}
              max={60}
              value={selected.tilt}
              onChange={(e) => patchLayer(selected.id, { tilt: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Spin · {selected.spinSpeed.toFixed(2)}</span>
            <input
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={selected.spinSpeed}
              onChange={(e) => patchLayer(selected.id, { spinSpeed: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Zoom · {selected.zoom.toFixed(2)}</span>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={selected.zoom}
              onChange={(e) => patchLayer(selected.id, { zoom: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selected.calm}
              onChange={(e) => patchLayer(selected.id, { calm: e.target.checked } as Partial<MakerLayer>)}
              className="accent-[#ff0606]"
            />
            <span className="maker-label">Calm mode</span>
          </label>
        </>
      ) : selected.kind === "text" ? (
        <>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Text</span>
            <input
              className="rounded border border-line bg-black/40 px-2 py-1 text-sm"
              value={selected.text}
              onChange={(e) => patchLayer(selected.id, { text: e.target.value } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Size · {selected.size}</span>
            <input
              type="range"
              min={12}
              max={240}
              value={selected.size}
              onChange={(e) => patchLayer(selected.id, { size: Number(e.target.value) } as Partial<MakerLayer>)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="maker-label">Color</span>
            <input
              type="color"
              value={selected.color}
              onChange={(e) => patchLayer(selected.id, { color: e.target.value } as Partial<MakerLayer>)}
            />
          </label>
        </>
      ) : (
        <p className="text-xs text-text-muted">
          {selected.kind} layer — drag it on canvas, toggle ⌁/lock in the
          layers panel.
        </p>
      )}
      <div className="maker-panel mt-auto p-3">
        <p className="maker-label">Glow</p>
        <p
          className="mt-1 text-sm font-bold"
          style={{
            fontFamily: "var(--font-heading)",
            color: "var(--color-accent)",
            textShadow: "0 0 20px rgba(255,6,6,0.5), 0 0 40px rgba(255,6,6,0.25)",
          }}
        >
          0 0 20px · 0 0 40px
        </p>
      </div>
    </aside>
  );
}

export default function App() {
  const doc = useMaker((s) => s.doc);
  const rainRef = useRef<HTMLCanvasElement | null>(null);
  const [sidecar, setSidecar] = useState<MakerSidecar | null>(null);

  const handleExport = async () => {
    const shot = snapshotStage(doc.canvas.w);
    if (!shot) return;
    const three: ThreeGrab[] = [];
    for (const l of doc.layers) {
      if (l.kind !== "sigil3d" || !l.visible) continue;
      const canvas = layerCanvas(l.id);
      if (canvas) three.push({ canvas, x: l.position.x, y: l.position.y, w: l.size, h: l.size });
    }
    const sc = await exportPNG(doc, shot, rainRef.current, three);
    setSidecar(sc);
    setTimeout(() => setSidecar(null), 6000);
  };

  return (
    <div className="maker-shell relative min-h-screen">
      <MatrixBackground glow />
      <div className="relative z-10 flex min-h-screen flex-col">
        <TopBar onExport={handleExport} />
        {sidecar && (
          <p className="maker-label relative z-20 border-b border-line bg-bg/80 px-4 py-1 text-accent">
            ✓ {sidecar.file} · {sidecar.w}×{sidecar.h} · copy the sidecar JSON to assets/gimp/
          </p>
        )}
        <div className="flex flex-1 gap-3 overflow-hidden p-3">
          <LayersPanel />
          <main className="maker-panel maker-canvas-dots relative flex flex-1 overflow-hidden p-2">
            <MakerStage rainRef={rainRef} />
          </main>
          <Inspector />
        </div>
      </div>
    </div>
  );
}
