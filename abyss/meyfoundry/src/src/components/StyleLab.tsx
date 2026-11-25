"use client";

import { useState } from "react";
import { Check, Copy, Palette, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  ACCENTS,
  BODY_FONTS,
  FOUNDRY_FONTS,
  HEADING_FONTS,
  LOGO_GLOWS,
  MEY_FONTS,
  VOID_TINTS,
  resetTheme,
  setBp,
  setMesh,
  setTheme,
  themeSummary,
  useFoundryTheme,
  type BodyFont,
  type FoundryFont,
  type HeadingFont,
  type MeyFont,
  type VoidTint,
} from "../stores/foundryTheme";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="ui-label mb-1.5 text-text-muted">{label}</p>
      {children}
    </div>
  );
}

function Pills<T extends string>({
  options,
  value,
  onPick,
  preview,
}: {
  options: Record<T, { label: string }>;
  value: T;
  onPick: (v: T) => void;
  preview?: (key: T) => string;
}) {
  const entries = Object.entries(options) as [T, { label: string }][];
  return (
    <div className="flex flex-wrap gap-1.5">
      {entries.map(([key, opt]) => (
        <button
          key={key}
          onClick={() => onPick(key)}
          style={preview ? { fontFamily: preview(key) } : undefined}
          className={cn(
            "rounded-lg border px-2.5 py-1.5 text-sm transition-colors",
            value === key
              ? "border-accent-2/50 bg-accent-2/15 text-text"
              : "border-line/40 text-text-muted hover:border-line hover:text-text",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      role="switch"
      aria-checked={on}
      className={cn(
        "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors",
        on ? "border-accent-2/50 bg-accent-2/15 text-text" : "border-line/40 text-text-muted",
      )}
    >
      {label}
      <span className={cn("relative h-5 w-9 rounded-full transition-colors", on ? "bg-accent-2" : "bg-text-muted/30")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", on ? "left-[18px]" : "left-0.5")} />
      </span>
    </button>
  );
}

function Slider({
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#a855f7]"
      />
      <span className="ui-num w-14 shrink-0 text-right text-xs text-text">{format(value)}</span>
    </div>
  );
}

function ColorSwatches({
  value,
  presets,
  onPick,
}: {
  value: string;
  presets: string[];
  onPick: (c: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {presets.map((c) => (
        <button
          key={c}
          title={c}
          onClick={() => onPick(c)}
          className={cn("h-7 w-7 rounded-full border-2 transition-all", value === c ? "border-white" : "border-line/40")}
          style={{ background: c }}
        />
      ))}
      <input
        type="color"
        value={value.length === 7 ? value : "#cc00ff"}
        onChange={(e) => onPick(e.target.value)}
        title="Custom color"
        className="h-7 w-9 cursor-pointer rounded border border-line/40 bg-transparent p-0.5"
      />
    </div>
  );
}

const MESH_COLORS = ["#1a1040", "#2a1656", "#1a0e28", "#251040", "#582C83", "#7c3aed"];
const LINE_COLORS = ["#a855f7", "#cc00ff", "#e9d5ff", "#582C83", "#7c3aed"];
const FOUNDRY_COLORS = ["#cc00ff", "#e9d5ff", "#a855f7", "#ffffff", "#7c3aed"];

/** StyleLab — floating customizer: wordmark, fonts, colors, background, 3D. */
export default function StyleLab() {
  const s = useFoundryTheme();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const text = `MeyFoundry theme setup:\n${themeSummary(s)}\n\n${JSON.stringify(s)}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Open style lab"
        className="fixed right-4 bottom-4 z-[90] rounded-full border border-white/10 bg-surface/80 p-2.5 text-text backdrop-blur-xl transition-transform hover:scale-105"
      >
        <Palette size={18} />
      </button>

      {open && (
        <aside className="foundry-card scrollbar-thin fixed top-20 right-4 bottom-4 z-[95] w-[320px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl p-5 max-sm:top-auto max-sm:bottom-16 max-sm:max-h-[55vh]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-xl font-semibold tracking-wide uppercase">Style lab</h2>
            <button onClick={() => setOpen(false)} aria-label="Close style lab" className="rounded p-1 text-text-muted hover:text-text">
              <X size={18} />
            </button>
          </div>

          <div className="space-y-5">
            <Row label="Mey font">
              <Pills<MeyFont> value={s.meyFont} onPick={(v) => setTheme({ meyFont: v })} options={MEY_FONTS} preview={(k) => MEY_FONTS[k].var} />
            </Row>
            <Row label="Foundry font">
              <Pills<FoundryFont> value={s.foundryFont} onPick={(v) => setTheme({ foundryFont: v })} options={FOUNDRY_FONTS} preview={(k) => FOUNDRY_FONTS[k].var} />
            </Row>
            <Row label="Foundry size">
              <Slider value={s.foundryScale} min={0.7} max={1.4} step={0.05} onChange={(v) => setTheme({ foundryScale: v })} format={(v) => `${v.toFixed(2)}x`} />
            </Row>
            <Row label="Foundry overlap">
              <Slider value={s.foundryOverlap} min={-0.3} max={0.2} step={0.01} onChange={(v) => setTheme({ foundryOverlap: v })} format={(v) => `${v.toFixed(2)}em`} />
            </Row>
            <Row label="Foundry spacing">
              <Slider value={s.foundrySpacing} min={-0.1} max={0.3} step={0.01} onChange={(v) => setTheme({ foundrySpacing: v })} format={(v) => `${v.toFixed(2)}em`} />
            </Row>
            <Row label="Foundry color">
              <ColorSwatches value={s.foundryColor} presets={FOUNDRY_COLORS} onPick={(c) => setTheme({ foundryColor: c })} />
            </Row>
            <Row label="Headings">
              <Pills<HeadingFont> value={s.headingFont} onPick={(v) => setTheme({ headingFont: v })} options={HEADING_FONTS} preview={(k) => HEADING_FONTS[k].var} />
            </Row>
            <Row label="Body">
              <Pills<BodyFont> value={s.bodyFont} onPick={(v) => setTheme({ bodyFont: v })} options={BODY_FONTS} preview={(k) => BODY_FONTS[k].var} />
            </Row>

            <Row label="Accent">
              <div className="flex gap-2">
                {ACCENTS.map((a, i) => (
                  <button
                    key={a.name}
                    title={a.name}
                    onClick={() => setTheme({ accent: i })}
                    className={cn("h-9 flex-1 rounded-lg border-2 transition-all", s.accent === i ? "border-white" : "border-transparent")}
                    style={{ background: `linear-gradient(135deg, ${a.a}, ${a.b})` }}
                  />
                ))}
              </div>
            </Row>
            <Row label="Logo glow">
              <Pills
                value={String(s.logoGlow)}
                onPick={(v) => setTheme({ logoGlow: Number(v) })}
                options={Object.fromEntries(LOGO_GLOWS.map((g) => [g.name, { label: g.name }])) as Record<string, { label: string }>}
              />
            </Row>
            <Row label="Void tint">
              <Pills<VoidTint>
                value={s.voidTint}
                onPick={(v) => setTheme({ voidTint: v })}
                options={{ void: { label: "Void" }, plum: { label: "Plum" }, black: { label: "Black" } }}
              />
            </Row>

            <div className="space-y-2">
              <Toggle on={s.meshEnabled} onClick={() => setTheme({ meshEnabled: !s.meshEnabled })} label="Mesh pulse" />
              <Toggle on={s.bpEnabled} onClick={() => setTheme({ bpEnabled: !s.bpEnabled })} label="Blueprint grid" />
              <Toggle on={s.models3d} onClick={() => setTheme({ models3d: !s.models3d })} label="3D models" />
            </div>

            {s.meshEnabled && (
              <>
                <Row label="Mesh duration">
                  <Slider value={s.mesh.duration} min={8} max={24} step={1} onChange={(v) => setMesh({ duration: v })} format={(v) => `${v}s`} />
                </Row>
                <Row label="Mesh opacity">
                  <Slider value={s.mesh.opacity} min={0.3} max={1} step={0.05} onChange={(v) => setMesh({ opacity: v })} format={(v) => `${Math.round(v * 100)}%`} />
                </Row>
                <Row label="Mesh travel">
                  <Slider value={s.mesh.travel} min={2} max={8} step={0.5} onChange={(v) => setMesh({ travel: v })} format={(v) => `${v}%`} />
                </Row>
                <Row label="Mesh blur">
                  <Slider value={s.mesh.blur} min={0} max={60} step={2} onChange={(v) => setMesh({ blur: v })} format={(v) => `${v}px`} />
                </Row>
                <Row label="Mesh m1">
                  <ColorSwatches value={s.mesh.m1} presets={MESH_COLORS} onPick={(c) => setMesh({ m1: c })} />
                </Row>
                <Row label="Mesh m2">
                  <ColorSwatches value={s.mesh.m2} presets={MESH_COLORS} onPick={(c) => setMesh({ m2: c })} />
                </Row>
                <Row label="Mesh m3">
                  <ColorSwatches value={s.mesh.m3} presets={MESH_COLORS} onPick={(c) => setMesh({ m3: c })} />
                </Row>
                <Row label="Mesh m4">
                  <ColorSwatches value={s.mesh.m4} presets={MESH_COLORS} onPick={(c) => setMesh({ m4: c })} />
                </Row>
              </>
            )}

            {s.bpEnabled && (
              <>
                <Row label="Grid size">
                  <Slider value={s.bp.grid} min={16} max={48} step={2} onChange={(v) => setBp({ grid: v })} format={(v) => `${v}px`} />
                </Row>
                <Row label="Grid opacity">
                  <Slider value={s.bp.opacity} min={0} max={0.4} step={0.01} onChange={(v) => setBp({ opacity: v })} format={(v) => `${Math.round(v * 100)}%`} />
                </Row>
                <Row label="Major opacity">
                  <Slider value={s.bp.majorOpacity} min={0} max={0.5} step={0.01} onChange={(v) => setBp({ majorOpacity: v })} format={(v) => `${Math.round(v * 100)}%`} />
                </Row>
                <Row label="Grid line">
                  <ColorSwatches value={s.bp.line} presets={LINE_COLORS} onPick={(c) => setBp({ line: c })} />
                </Row>
                <div className="space-y-2">
                  <Toggle on={s.bp.major} onClick={() => setBp({ major: !s.bp.major })} label="Major gridlines" />
                  <Toggle on={s.bp.fade} onClick={() => setBp({ fade: !s.bp.fade })} label="Edge fade" />
                </div>
              </>
            )}

            <Row label="Presets">
              <div className="flex gap-2">
                {[
                  { name: "Lodge", patch: { meshEnabled: true, bpEnabled: true, voidTint: "plum" as VoidTint, accent: 0 } },
                  { name: "Neon", patch: { meshEnabled: true, bpEnabled: true, voidTint: "void" as VoidTint, accent: 1 } },
                  { name: "Ghost", patch: { meshEnabled: false, bpEnabled: false, voidTint: "black" as VoidTint, accent: 3 } },
                ].map((p) => (
                  <button
                    key={p.name}
                    onClick={() => setTheme(p.patch)}
                    className="flex-1 rounded-lg border border-line/40 px-2 py-1.5 font-mono text-[11px] uppercase tracking-wider text-text-muted transition-colors hover:border-line hover:text-text"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </Row>

            <div className="flex gap-2 pt-1">
              <button
                onClick={copy}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-accent-2 px-3 py-2 font-heading text-xs font-bold uppercase tracking-widest text-white transition-colors hover:brightness-110"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Copied!" : "Copy setup"}
              </button>
              <button
                onClick={() => resetTheme()}
                aria-label="Reset theme"
                className="rounded-lg border border-line/40 px-3 py-2 text-text-muted transition-colors hover:border-line hover:text-text"
              >
                <RotateCcw size={14} />
              </button>
            </div>
            <p className="text-[10px] leading-relaxed text-text-muted">
              Paste the copied setup back to lock it in as the site default.
            </p>
          </div>
        </aside>
      )}
    </>
  );
}
