"use client";

import { useState } from "react";
import { RotateCcw, Shuffle, Copy, Check } from "lucide-react";
import {
  BODY_FONTS,
  HEADING_FONTS,
  HERO_FONTS,
  LOGO_GLOWS,
  MEY_FONTS,
  VOID_TINTS,
  themeSummary,
  useTheme,
  type BgEffect,
} from "@/lib/store";

const ACCENTS = ["#ff0066", "#e11d48", "#ff3385", "#ff8ab5", "#be123c", "#f472b6", "#881337"];
const ACCENT2S = ["#ff8ab5", "#fbe9ef", "#ffb3cd", "#ff0066", "#e11d48"];
const HERO_COLORS = ["", "#ff0066", "#ff8ab5", "#fbe9ef", "#ffb3cd", "#e11d48"];
const EFFECTS: { id: BgEffect; label: string; hint: string }[] = [
  { id: "march", label: "March Lines", hint: "rising crowd pinstripes" },
  { id: "sweep", label: "Searchlights", hint: "ground rally beams" },
  { id: "ticks", label: "Ballot Ticks", hint: "pink sparks + ✓" },
  { id: "spots", label: "Glow Pockets", hint: "pink mist drifts" },
  { id: "horizon", label: "Ember Dawn", hint: "struggle sunrise band" },
  { id: "assembly", label: "Assembly", hint: "people's hall silhouette" },
  { id: "pulse", label: "Drum Pulse", hint: "war-drum shockwaves" },
  { id: "crowd", label: "Crowd Mass", hint: "jostling rally floor" },
  { id: "flag", label: "Banner + Chant", hint: "rippling band + PA sweep" },
];

export default function CustomizeTab({ onClose }: { onClose: () => void }) {
  const t = useTheme();
  const [copied, setCopied] = useState(false);

  const shuffle = () => {
    const names = ["HammerPink", "StruggleNight", "RallyRed", "PaperMuster"];
    t.applyPreset(names[Math.floor(Math.random() * names.length)]);
  };

  const copySetup = async () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { set, toggleEffect, applyPreset, reset, ...settings } = t;
    const text = `MeyVanguard theme setup:\n${themeSummary(settings)}\n\n${JSON.stringify(settings)}`;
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

  const shareUrl = async () => {
    const p = new URLSearchParams({
      accent: t.accent.replace("#", ""),
      accent2: t.accent2.replace("#", ""),
      bg: t.effects.join(","),
      speed: String(t.speed),
      opacity: String(t.opacity),
    });
    try {
      await navigator.clipboard.writeText(`${location.origin}${location.pathname}?${p}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* noop */ }
  };

  return (
    <div className="fixed inset-0 z-[90] flex justify-end bg-black/50" onClick={onClose}>
      <aside
        className="landing-card h-full w-full max-w-sm overflow-y-auto rounded-none p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Customize</h2>
          <button onClick={onClose} className="rounded-full border border-[var(--color-line-soft)] px-3 py-1 text-xs">Close</button>
        </div>

        <Label>Presets</Label>
        <div className="mb-5 flex flex-wrap gap-2">
          {["HammerPink", "StruggleNight", "RallyRed", "PaperMuster"].map((p) => (
            <button
              key={p}
              onClick={() => t.applyPreset(p)}
              className={`rounded-full border px-3 py-1.5 text-xs ${t.preset === p ? "bg-white text-black" : "border-[var(--color-line-soft)]"}`}
            >
              {p}
            </button>
          ))}
          <button onClick={shuffle} className="flex items-center gap-1 rounded-full border border-[var(--color-line-soft)] px-3 py-1.5 text-xs">
            <Shuffle size={12} /> Shuffle
          </button>
          <button onClick={t.reset} className="flex items-center gap-1 rounded-full border border-[var(--color-line-soft)] px-3 py-1.5 text-xs">
            <RotateCcw size={12} /> Reset
          </button>
        </div>

        <Label>Vanguard font</Label>
        <Pills
          options={HERO_FONTS}
          value={t.heroFont}
          onPick={(v) => t.set({ heroFont: v as typeof t.heroFont })}
          preview={(k) => HERO_FONTS[k as keyof typeof HERO_FONTS].var}
        />
        <Slider label={`Vanguard size ${t.heroScale.toFixed(2)}x`} value={t.heroScale} min={0.4} max={1.8} step={0.05} format={(v) => `${v.toFixed(2)}x`} onChange={(v) => t.set({ heroScale: v })} />
        <Slider label={`Vanguard overlap ${t.heroOverlap.toFixed(2)}em`} value={t.heroOverlap} min={-0.8} max={0.1} step={0.01} format={(v) => `${v.toFixed(2)}em`} onChange={(v) => t.set({ heroOverlap: v })} />
        <Slider label={`Vanguard spacing ${t.heroSpacing.toFixed(2)}em`} value={t.heroSpacing} min={-0.2} max={0.3} step={0.01} format={(v) => `${v.toFixed(2)}em`} onChange={(v) => t.set({ heroSpacing: v })} />
        <Label>Vanguard color</Label>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {HERO_COLORS.map((c) => (
            <button
              key={c || "auto"}
              title={c || "Auto (accent)"}
              onClick={() => t.set({ heroColor: c })}
              className="h-7 w-7 rounded-full border-2"
              style={{
                background: c || `linear-gradient(135deg, ${t.accent} 50%, ${t.accent2} 50%)`,
                borderColor: t.heroColor === c ? "#fff" : "transparent",
              }}
            />
          ))}
          <input type="color" value={t.heroColor || t.accent} onChange={(e) => t.set({ heroColor: e.target.value })} className="h-7 w-9 cursor-pointer bg-transparent" aria-label="Custom vanguard color" />
        </div>

        <Label>Mey font</Label>
        <Pills options={MEY_FONTS} value={t.meyFont} onPick={(v) => t.set({ meyFont: v as typeof t.meyFont })} preview={(k) => MEY_FONTS[k as keyof typeof MEY_FONTS].var} />
        <div className="mt-4" />
        <Label>Headings</Label>
        <Pills options={HEADING_FONTS} value={t.headingFont} onPick={(v) => t.set({ headingFont: v as typeof t.headingFont })} preview={(k) => HEADING_FONTS[k as keyof typeof HEADING_FONTS].var} />
        <div className="mt-4" />
        <Label>Body</Label>
        <Pills options={BODY_FONTS} value={t.bodyFont} onPick={(v) => t.set({ bodyFont: v as typeof t.bodyFont })} preview={(k) => BODY_FONTS[k as keyof typeof BODY_FONTS].var} />
        <div className="mb-5" />

        <Label>Accent (struggle pink)</Label>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {ACCENTS.map((a) => (
            <button
              key={a}
              onClick={() => t.set({ accent: a })}
              aria-label={a}
              className="h-7 w-7 rounded-full border-2"
              style={{ background: a, borderColor: t.accent === a ? "#fff" : "transparent" }}
            />
          ))}
          <input type="color" value={t.accent} onChange={(e) => t.set({ accent: e.target.value })} className="h-7 w-9 cursor-pointer bg-transparent" aria-label="Custom accent" />
        </div>

        <Label>Second accent (blush)</Label>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {ACCENT2S.map((a) => (
            <button
              key={a}
              onClick={() => t.set({ accent2: a })}
              aria-label={a}
              className="h-7 w-7 rounded-full border-2"
              style={{ background: a, borderColor: t.accent2 === a ? "#fff" : "transparent" }}
            />
          ))}
          <input type="color" value={t.accent2} onChange={(e) => t.set({ accent2: e.target.value })} className="h-7 w-9 cursor-pointer bg-transparent" aria-label="Custom second accent" />
        </div>

        <Label>Void tint</Label>
        <div className="mb-5 flex flex-wrap gap-2">
          {(Object.keys(VOID_TINTS) as (keyof typeof VOID_TINTS)[]).map((v) => (
            <button
              key={v}
              onClick={() => t.set({ voidTint: v })}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${t.voidTint === v ? "bg-white text-black" : "border-[var(--color-line-soft)]"}`}
            >
              <span className="h-3 w-3 rounded-full" style={{ background: VOID_TINTS[v].bg, border: "1px solid #ffffff44" }} />
              {VOID_TINTS[v].label}
            </button>
          ))}
        </div>

        <Label>Background FX (viewport-ambient, logo-independent)</Label>
        <div className="mb-4 grid grid-cols-2 gap-2">
          {EFFECTS.map((e) => (
            <button
              key={e.id}
              onClick={() => t.toggleEffect(e.id)}
              aria-pressed={t.effects.includes(e.id)}
              className={`rounded-xl border p-2.5 text-left ${t.effects.includes(e.id) ? "border-[var(--color-primary)] bg-[rgba(255,0,102,0.12)]" : "border-[var(--color-line-soft)]"}`}
            >
              <div className="text-xs font-medium">{e.label}</div>
              <div className="text-[10px] text-[var(--color-caption)]">{e.hint}</div>
            </button>
          ))}
        </div>

        <Slider label={`Density ${t.density}`} value={t.density} min={0} max={100} step={1} format={(v) => `${v}`} onChange={(v) => t.set({ density: v })} />
        <Slider label={`Speed ${t.speed.toFixed(1)}x`} value={t.speed} min={0} max={2} step={0.1} format={(v) => `${v.toFixed(1)}x`} onChange={(v) => t.set({ speed: v })} />
        <Slider label={`Opacity ${Math.round(t.opacity * 100)}%`} value={t.opacity} min={0.05} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => t.set({ opacity: v })} />
        <Slider label={`Sigil mix ${Math.round(t.sigilMix * 100)}%`} value={t.sigilMix} min={0} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => t.set({ sigilMix: v })} />

        <Label>Logo glow</Label>
        <div className="mb-5 flex flex-wrap gap-2">
          {LOGO_GLOWS.map((g, i) => (
            <button key={g.name} onClick={() => t.set({ logoGlow: i })} className={`rounded-full border px-3 py-1.5 text-xs ${t.logoGlow === i ? "bg-white text-black" : "border-[var(--color-line-soft)]"}`}>{g.name}</button>
          ))}
        </div>

        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Toggle on={t.grain} onClick={() => t.set({ grain: !t.grain })} label="Grain" />
        </div>

        <Label>Motion</Label>
        <div className="mb-5 flex flex-wrap gap-2">
          {(["auto", "full", "calm", "off"] as const).map((m) => (
            <button key={m} onClick={() => t.set({ motion: m })} className={`rounded-full border px-3 py-1.5 text-xs ${t.motion === m ? "bg-white text-black" : "border-[var(--color-line-soft)]"}`}>{m}</button>
          ))}
        </div>

        <Label>Logo</Label>
        <div className="mb-6 flex flex-wrap gap-2">
          {(["full", "mono-white", "mono-black"] as const).map((v) => (
            <button key={v} onClick={() => t.set({ logoVariant: v })} className={`rounded-full border px-3 py-1.5 text-xs ${t.logoVariant === v ? "bg-white text-black" : "border-[var(--color-line-soft)]"}`}>{v}</button>
          ))}
        </div>

        <div className="flex gap-2">
          <button onClick={copySetup} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-black">
            {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Copied!" : "Copy setup"}
          </button>
          <button onClick={shareUrl} className="flex-1 rounded-full border border-[var(--color-line-soft)] px-4 py-2 text-xs">Copy share URL</button>
        </div>
        <p className="mt-3 text-[10px] text-[var(--color-caption)]">Saved to localStorage under <span className="font-mono">meyvanguard-theme-v1</span>. Paste the setup back to lock it in as the default.</p>
      </aside>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 mt-5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-caption)]" style={{ marginTop: 0 }}>{children}</div>;
}

function Pills({ options, value, onPick, preview }: {
  options: Record<string, { label: string }>;
  value: string;
  onPick: (v: string) => void;
  preview: (key: string) => string;
}) {
  return (
    <div className="mb-1 flex flex-wrap gap-1.5">
      {Object.entries(options).map(([key, opt]) => (
        <button
          key={key}
          onClick={() => onPick(key)}
          style={{ fontFamily: preview(key) }}
          className={`rounded-lg border px-2.5 py-1.5 text-sm ${value === key ? "border-white/60 bg-white/10 text-white" : "border-[var(--color-line-soft)] text-[var(--color-text-muted)]"}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`rounded-full border px-3 py-1.5 text-xs ${on ? "border-[var(--color-primary)] bg-[rgba(255,0,102,0.15)]" : "border-[var(--color-line-soft)]"}`}>
      {label}: {on ? "on" : "off"}
    </button>
  );
}

function Slider({ label, value, min, max, step, format, onChange }: { label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 flex items-center justify-between text-xs text-[var(--color-text-muted)]">
        {label}<span className="font-mono">{format(value)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#ff0066]" />
    </label>
  );
}
