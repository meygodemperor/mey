"use client";

import { useState, type CSSProperties } from "react";
import {
  ELEMENTS,
  type MeyElement,
  type MeyExplorerEntry,
  type MeyTuningSliderKnob,
} from "@meymatrix/ui";
import { MeyButton } from "@meymatrix/ui/button";
import { MeyCard } from "@meymatrix/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Per-voice defaults for the direct-var basics (mirror the voice CSS
 * fallbacks — button/card voices, not theme data). */
const VOICE_DEFAULTS: Record<string, Record<string, number>> = {
  shadow: { "--btn-radius": 6, "--card-radius": 8, "--card-pad": 24 },
  fire: { "--btn-radius": 10, "--card-radius": 16, "--card-pad": 16 },
  sun: { "--btn-radius": 6, "--card-radius": 12, "--card-pad": 24 },
};

function voiceDefault(element: MeyElement, key: string): number {
  return VOICE_DEFAULTS[element]?.[key] ?? VOICE_DEFAULTS.shadow[key] ?? 0;
}

/** Structural fine-tuning — sliders write direct vars on the preview.
 * Session-only: Reset clears, reload clears. */
export function CustomizePanel({ entry }: { entry: MeyExplorerEntry }) {
  const [element, setElement] = useState<MeyElement>("shadow");
  const [bp, setBp] = useState<"mobile" | "desktop">("desktop");
  const [vars, setVars] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<boolean>(false);
  const renderTest = entry.renderTest;
  const sections = entry.customize?.sections ?? [];

  if (!renderTest || sections.length === 0) {
    return <p className="text-sm text-muted-foreground">No tunable settings.</p>;
  }

  const pickElement = (id: string) => {
    setElement(id as MeyElement);
    setVars({});
  };

  const reset = () => {
    setVars({});
    setElement("shadow");
  };

  const sliderValue = (knob: MeyTuningSliderKnob): number => {
    const direct = vars[knob.key];
    if (direct !== undefined) return Number(direct.replace("px", ""));
    return voiceDefault(element, knob.key);
  };

  const setSlider = (knob: MeyTuningSliderKnob, value: number) => {
    setVars((v) => ({ ...v, [knob.key]: `${value}${knob.unit ?? ""}` }));
  };

  const varStyle = Object.fromEntries(
    Object.entries(vars).filter(([, v]) => v !== ""),
  ) as CSSProperties;

  const edited = Object.entries(vars);
  const css =
    edited.length === 0
      ? "/* move a slider to generate CSS */"
      : `.mey-${entry.id.toLowerCase()}-tuned {\n${edited.map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(css);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = css;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <MeyCard>
        <div className="space-y-4 p-6">
          <div className="space-y-1.5">
            <Label>element</Label>
            <Select value={element} onValueChange={pickElement}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ELEMENTS.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {sections.map((section) => (
            <div key={section.title} className="space-y-3">
              <h3 className="text-base font-semibold">{section.title}</h3>
              {section.knobs.map((sl) => {
                const v = sliderValue(sl);
                return (
                  <div key={sl.key} className="space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <Label>{sl.label ?? sl.key}</Label>
                      <span className="font-mono text-xs text-muted-foreground">
                        {v}
                        {sl.unit ?? ""}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={sl.min}
                      max={sl.max}
                      step={sl.step ?? 1}
                      value={v}
                      onChange={(e) => setSlider(sl, Number(e.target.value))}
                      className="w-full accent-primary"
                      aria-label={sl.label ?? sl.key}
                    />
                  </div>
                );
              })}
            </div>
          ))}
          <MeyButton variant="outline" className="w-full" onClick={reset}>
            Reset
          </MeyButton>
        </div>
      </MeyCard>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <MeyButton
            variant={bp === "desktop" ? "default" : "outline"}
            size="sm"
            onClick={() => setBp("desktop")}
          >
            Desktop
          </MeyButton>
          <MeyButton
            variant={bp === "mobile" ? "default" : "outline"}
            size="sm"
            onClick={() => setBp("mobile")}
          >
            Mobile
          </MeyButton>
        </div>
        <MeyCard className="p-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Preview · {bp === "mobile" ? "mobile presentation" : "desktop presentation"}
          </p>
          <div className={bp === "mobile" ? "force-mobile mx-auto max-w-[390px]" : undefined} style={varStyle}>
            {renderTest({ element })}
          </div>
        </MeyCard>
        <pre className="overflow-x-auto rounded-md bg-muted p-4 text-xs leading-relaxed">
          {css}
        </pre>
        <div className="flex gap-2">
          <MeyButton variant="secondary" size="sm" onClick={copy}>
            {copied ? "Copied!" : "Copy CSS"}
          </MeyButton>
        </div>
      </div>
    </div>
  );
}
