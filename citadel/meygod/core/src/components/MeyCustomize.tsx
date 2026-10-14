"use client";

import { useState } from "react";
import { cn } from "../cn";
import { MEY_LOGO_GLOWS, useMeyCustomize } from "./MeyCustomizeProvider";
import { listBrands, getBrand, type MeyEmblem } from "../brands";

export interface MeyCustomizeProps {
  /** Heading shown at the top of the page. */
  title?: string;
  /** Optional back link (e.g. "/"). */
  backHref?: string;
  /** Optional slot rendered under the preview (app-specific examples). */
  preview?: React.ReactNode;
  className?: string;
}

const ACCENTS = ["#ff0606", "#ff0066", "#e11d48", "#ffe600", "#cc00ff", "#22e06a", "#0066ff", "#44ffff"];

/**
 * MeyCustomize — the full-page editor.
 *
 * Exact control over every axis the provider exposes, grouped into sections,
 * with a live preview that re-themes inline. Pair with MeyCustomizeTab, which
 * exposes only the pre-selected directions.
 */
export function MeyCustomize({ title = "Customize", backHref, preview, className }: MeyCustomizeProps) {
  const { config, theme, set, toggleEffect, applyPreset, applyBrand, reset } = useMeyCustomize();
  const [copied, setCopied] = useState(false);
  const v = getBrand(theme.brand);

  const copySetup = async () => {
    const text = `Mey theme — ${v.label}\n${JSON.stringify(theme, null, 2)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className={cn("mx-auto max-w-5xl px-6 py-24", className)}>
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          {backHref && (
            <a href={backHref} className="font-mono text-[11px] uppercase tracking-[0.2em] text-text-muted hover:text-text">
              ← Back
            </a>
          )}
          <h1 className="mt-2 font-heading text-3xl text-text">{title}</h1>
          <p className="mt-1 text-sm text-text-muted">
            Exact control. MeyBrand sets the broad identity — everything below overrides it.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={reset} className="rounded-full border border-line px-4 py-2 text-xs text-text-muted hover:text-text">
            Reset
          </button>
          <button onClick={copySetup} className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-bg">
            {copied ? "Copied!" : "Copy setup"}
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <Section title="MeyBrand">
            <div className="flex flex-wrap gap-2">
              {listBrands().map((brand) => {
                const key = brand.name as MeyEmblem;
                return (
                  <button
                    key={key}
                    onClick={() => applyBrand(key)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-left text-xs transition-colors",
                      theme.brand === key ? "border-accent bg-accent/10" : "border-line hover:border-accent/40"
                    )}
                  >
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{ background: (brand.cssVars as Record<string, string>)["--color-accent"] }}
                    />
                    <span>
                      <span className="block font-medium text-text">{brand.label}</span>
                      <span className="block text-[10px] text-text-muted">{brand.blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Directions">
            <div className="flex flex-wrap gap-2">
              {Object.keys(config.presets).map((p) => (
                <button
                  key={p}
                  onClick={() => applyPreset(p)}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-xs",
                    theme.preset === p ? "border-accent bg-accent/15 text-text" : "border-line text-text-muted hover:text-text"
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </Section>

          <Section title="Typography">
            <div className="space-y-5">
              <FontRow label="Heading" options={config.fonts.heading} value={theme.headingFont} onPick={(headingFont) => set({ headingFont })} />
              <FontRow label="Body" options={config.fonts.body} value={theme.bodyFont} onPick={(bodyFont) => set({ bodyFont })} />
              <FontRow label="Logo (Mey)" options={config.fonts.logo} value={theme.logoFont} onPick={(logoFont) => set({ logoFont })} />
              <FontRow label="Hero (display)" options={config.fonts.hero} value={theme.heroFont} onPick={(heroFont) => set({ heroFont })} />
            </div>
          </Section>

          <Section title="Colors">
            <div className="space-y-4">
              <ColorRow label="Accent" value={theme.accent} onChange={(accent) => set({ accent })} />
              <ColorRow label="Second accent" value={theme.accent2} onChange={(accent2) => set({ accent2 })} />
            </div>
          </Section>

          <Section title="Ambient effects">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {config.effects.map((e) => {
                const on = theme.effects.includes(e.id);
                return (
                  <button
                    key={e.id}
                    onClick={() => toggleEffect(e.id)}
                    aria-pressed={on}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors",
                      on ? "border-accent bg-accent/10" : "border-line hover:border-accent/40"
                    )}
                  >
                    <div className="text-xs font-medium text-text">{e.label}</div>
                    <div className="text-[10px] text-text-muted">{e.hint}</div>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 space-y-3">
              <Slider label={`Density ${theme.density}`} value={theme.density} min={0} max={100} step={1} onChange={(density) => set({ density })} />
              <Slider label={`Speed ${theme.speed.toFixed(1)}x`} value={theme.speed} min={0} max={2} step={0.1} onChange={(speed) => set({ speed })} />
              <Slider label={`Opacity ${Math.round(theme.opacity * 100)}%`} value={theme.opacity} min={0.05} max={1} step={0.05} onChange={(opacity) => set({ opacity })} />
            </div>
          </Section>

          <Section title="Motion & logo">
            <div className="mb-4 flex flex-wrap gap-2">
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
              <button
                onClick={() => set({ grain: !theme.grain })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs",
                  theme.grain ? "border-accent bg-accent/15 text-text" : "border-line text-text-muted"
                )}
              >
                grain: {theme.grain ? "on" : "off"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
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
          </Section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-surface/60 p-5">
            <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">Preview</div>
            <div className="mb-4 rounded-xl border border-line/60 p-4" style={{ background: v.inspiration.cardBg }}>
              <div className="font-heading text-lg" style={{ color: theme.accent }}>
                {v.label}
              </div>
              <p className="mt-1 text-xs" style={{ color: v.inspiration.chipText }}>
                {v.blurb}
              </p>
              <div className="mt-3 flex gap-2">
                <span
                  className="rounded-full px-3 py-1 text-[10px]"
                  style={{ background: v.inspiration.chipBg, color: v.inspiration.chipText }}
                >
                  {theme.preset}
                </span>
                <span className="rounded-full border border-line px-3 py-1 text-[10px] text-text-muted">
                  {theme.motion}
                </span>
              </div>
            </div>
            {preview}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 font-heading text-sm uppercase tracking-[0.15em] text-text-muted">{title}</h2>
      {children}
    </section>
  );
}

function FontRow({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: { key: string; label: string; cssVar: string }[];
  value: string;
  onPick: (key: string) => void;
}) {
  return (
    <div>
      <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.key}
            onClick={() => onPick(o.key)}
            style={{ fontFamily: o.cssVar }}
            className={cn(
              "rounded-lg border px-2.5 py-1.5 text-sm",
              value === o.key ? "border-accent bg-accent/15 text-text" : "border-line text-text-muted"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-text">{label}</span>
      <div className="flex items-center gap-2">
        <div className="flex gap-1.5">
          {ACCENTS.map((a) => (
            <button
              key={a}
              aria-label={a}
              onClick={() => onChange(a)}
              className="h-6 w-6 rounded-full border-2"
              style={{ background: a, borderColor: value === a ? "#fff" : "transparent" }}
            />
          ))}
        </div>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-9 cursor-pointer bg-transparent"
          aria-label={`Custom ${label}`}
        />
      </div>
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
    <label className="block">
      <span className="mb-1 block text-xs text-text-muted">{label}</span>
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
