"use client";

import { useState } from "react";
import { cn } from "../cn";
import { MEY_LOGO_GLOWS, useMeyCustomize } from "./MeyCustomizeProvider";
import { listBrands, getBrand, type MeyEmblem } from "../brands";

export interface MeyCustomizeTabProps {
  open: boolean;
  onClose: () => void;
  /** Link to the full /customize page. */
  customizeHref?: string;
  className?: string;
}

const ACCENTS = ["#ff0606", "#ff0066", "#e11d48", "#ffe600", "#cc00ff", "#22e06a", "#0066ff", "#44ffff"];

/**
 * MeyCustomizeTab — the quick, AI-preset-driven slide-in panel.
 *
 * The heavy lifting is done by the broad presets the app ships (the "AI setup").
 * This panel lets a visitor pick a direction, nudge the accent, and toggle the
 * ambient effects — then copy the setup or link to the full /customize page.
 */
export function MeyCustomizeTab({ open, onClose, customizeHref = "/customize", className }: MeyCustomizeTabProps) {
  const { config, theme, set, toggleEffect, applyPreset, applyBrand, reset } = useMeyCustomize();
  const [copied, setCopied] = useState(false);
  const v = getBrand(theme.brand);

  const copySetup = async () => {
    const text = [
      `Mey theme setup — ${v.label}`,
      `Preset: ${theme.preset}`,
      `Accent: ${theme.accent} / ${theme.accent2}`,
      `Effects: ${theme.effects.join(", ") || "none"}`,
      `Density ${theme.density} · Speed ${theme.speed} · Opacity ${theme.opacity}`,
      `Motion: ${theme.motion}`,
      "",
      JSON.stringify(theme),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  if (!open) return null;

  return (
    <div className={cn("fixed inset-0 z-[90] flex justify-end", className)} onClick={onClose}>
      <aside
        className="h-full w-full max-w-sm overflow-y-auto border-l border-line bg-surface p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-heading text-sm uppercase tracking-wider text-text">Customize</h2>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">
              {v.label}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-line px-3 py-1 text-xs text-text-muted hover:text-text"
          >
            Close
          </button>
        </div>

        <p className="mb-4 rounded-lg border border-line bg-accent/5 p-3 text-[11px] leading-relaxed text-text-muted">
          These directions were preselected for {v.label}. Pick one, nudge the accent, or open the
          full editor for exact control.
        </p>

        <Label>Directions</Label>
        <div className="mb-5 flex flex-wrap gap-2">
          {Object.keys(config.presets).map((p) => (
            <button
              key={p}
              onClick={() => applyPreset(p)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs transition-colors",
                theme.preset === p
                  ? "border-accent bg-accent/15 text-text"
                  : "border-line text-text-muted hover:text-text"
              )}
            >
              {p}
            </button>
          ))}
          <button
            onClick={reset}
            className="rounded-full border border-line px-3 py-1.5 text-xs text-text-muted hover:text-text"
          >
            Reset
          </button>
        </div>

        <Label>MeyBrand</Label>
        <div className="mb-5 flex flex-wrap gap-2">
          {listBrands().map((brand) => {
            const key = brand.name as MeyEmblem;
            return (
              <button
                key={key}
                onClick={() => applyBrand(key)}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors",
                  theme.brand === key
                    ? "border-accent bg-accent/15 text-text"
                    : "border-line text-text-muted hover:text-text"
                )}
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    background: (brand.cssVars as Record<string, string>)["--color-accent"],
                  }}
                />
                {brand.label}
              </button>
            );
          })}
        </div>

        <Label>Accent</Label>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {ACCENTS.map((a) => (
            <button
              key={a}
              aria-label={a}
              onClick={() => set({ accent: a })}
              className="h-7 w-7 rounded-full border-2"
              style={{ background: a, borderColor: theme.accent === a ? "#fff" : "transparent" }}
            />
          ))}
          <input
            type="color"
            value={theme.accent}
            onChange={(e) => set({ accent: e.target.value })}
            className="h-7 w-9 cursor-pointer bg-transparent"
            aria-label="Custom accent"
          />
        </div>

        <Label>Ambient effects</Label>
        <div className="mb-5 grid grid-cols-2 gap-2">
          {config.effects.map((e) => {
            const on = theme.effects.includes(e.id);
            return (
              <button
                key={e.id}
                onClick={() => toggleEffect(e.id)}
                aria-pressed={on}
                className={cn(
                  "rounded-xl border p-2.5 text-left transition-colors",
                  on ? "border-accent bg-accent/10" : "border-line"
                )}
              >
                <div className="text-xs font-medium text-text">{e.label}</div>
                <div className="text-[10px] text-text-muted">{e.hint}</div>
              </button>
            );
          })}
        </div>

        <Slider
          label={`Density ${theme.density}`}
          value={theme.density}
          min={0}
          max={100}
          step={1}
          onChange={(density) => set({ density })}
        />
        <Slider
          label={`Speed ${theme.speed.toFixed(1)}x`}
          value={theme.speed}
          min={0}
          max={2}
          step={0.1}
          onChange={(speed) => set({ speed })}
        />
        <Slider
          label={`Opacity ${Math.round(theme.opacity * 100)}%`}
          value={theme.opacity}
          min={0.05}
          max={1}
          step={0.05}
          onChange={(opacity) => set({ opacity })}
        />

        <Label>Motion</Label>
        <div className="mb-5 flex flex-wrap gap-2">
          {(["auto", "full", "calm", "off"] as const).map((m) => (
            <button
              key={m}
              onClick={() => set({ motion: m })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs",
                theme.motion === m ? "border-accent bg-accent/15 text-text" : "border-line text-text-muted"
              )}
            >
              {m}
            </button>
          ))}
        </div>

        <Label>Logo glow</Label>
        <div className="mb-6 flex flex-wrap gap-2">
          {MEY_LOGO_GLOWS.map((g, i) => (
            <button
              key={g.name}
              onClick={() => set({ logoGlow: i })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs",
                theme.logoGlow === i ? "border-accent bg-accent/15 text-text" : "border-line text-text-muted"
              )}
            >
              {g.name}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={copySetup}
            className="flex-1 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
          >
            {copied ? "Copied!" : "Copy setup"}
          </button>
          <a
            href={customizeHref}
            className="flex-1 rounded-full border border-line px-4 py-2 text-center text-xs text-text-muted hover:text-text"
          >
            Full editor
          </a>
        </div>
      </aside>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 mt-5 font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">
      {children}
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 flex items-center justify-between text-xs text-text-muted">
        <span>{label}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--color-accent)]"
      />
    </label>
  );
}
