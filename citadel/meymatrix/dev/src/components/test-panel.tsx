"use client";

import { useState } from "react";
import { ELEMENTS, resolveCarouselElements, type MeyExplorerEntry, type MeyExplorerProp, type MeyElement } from "@meymatrix/ui";
import { MeyButton } from "@meymatrix/ui/button";
import { MeyCard } from "@meymatrix/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type Bag = Record<string, unknown>;

const NULL_SENTINEL = "__null__";

/** Registry default string → live value. */
function parseDefault(def?: string): unknown {
  if (def === undefined) return undefined;
  if (def === "false") return false;
  if (def === "true") return true;
  if (/^-?\d+(\.\d+)?$/.test(def)) return Number(def);
  if (def.startsWith('"') && def.endsWith('"')) return def.slice(1, -1);
  return def;
}

function initialBag(entry: MeyExplorerEntry): Bag {
  const bag: Bag = {};
  for (const p of entry.props ?? []) {
    if (!p.control) continue;
    if (p.control.kind === "element") {
      bag[p.name] = "wheel";
      continue;
    }
    const d = parseDefault(p.default);
    if (d !== undefined) bag[p.name] = d;
    else if (p.control.kind === "boolean") bag[p.name] = false;
  }
  return bag;
}

function formatOption(option: string | null): string {
  return option === null ? "null" : option;
}

/** True when the bag value equals the registry default — omitted from the snippet. */
function isDefault(prop: MeyExplorerProp, value: unknown): boolean {
  if (prop.default === undefined || value === undefined) return false;
  if (typeof value === "boolean") return prop.default === String(value);
  if (typeof value === "number") return Number(prop.default) === value;
  if (typeof value === "string") return prop.default === `"${value}"`;
  return false;
}

/** Current bag → a JSX snippet mirroring the Usage tab. */
function toJsx(entry: MeyExplorerEntry, bag: Bag): string {
  const parts: string[] = [];
  for (const p of entry.props ?? []) {
    if (!(p.name in bag)) continue;
    const v = bag[p.name];
    if (v === undefined || isDefault(p, v)) continue;
    if (typeof v === "boolean") {
      if (v) parts.push(p.name);
      continue;
    }
    if (v === null) {
      parts.push(`${p.name}={null}`);
      continue;
    }
    if (Array.isArray(v)) {
      parts.push(`${p.name}={${JSON.stringify(v)}}`);
      continue;
    }
    if (typeof v === "number") {
      parts.push(`${p.name}={${v}}`);
      continue;
    }
    parts.push(`${p.name}="${v}"`);
  }
  return `<${entry.name}${parts.length ? ` ${parts.join(" ")}` : ""} />`;
}

function ControlRow({ prop, children }: { prop: MeyExplorerProp; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label title={prop.description}>{prop.name}</Label>
      {children}
    </div>
  );
}

export function TestPanel({ entry }: { entry: MeyExplorerEntry }) {
  const [bag, setBag] = useState<Bag>(() => initialBag(entry));
  const [events, setEvents] = useState<string[]>([]);
  const renderTest = entry.renderTest;

  if (!renderTest) {
    return <p className="text-sm text-muted-foreground">No testable props.</p>;
  }

  const set = (name: string, value: unknown) =>
    setBag((b) => {
      if (value === undefined) {
        const next = { ...b };
        delete next[name];
        return next;
      }
      return { ...b, [name]: value };
    });

  const onEvent = (message: string) =>
    setEvents((ev) => [message, ...ev].slice(0, 5));

  /** Origin select ↔ elements chips are linked: presets drive seating, null
   * needs an explicit list. Seeded from the preset being left. */
  const handleOrigin = (raw: string) => {
    const value = raw === NULL_SENTINEL ? null : raw;
    setBag((b) => {
      const next: Bag = { ...b, origin: value };
      if (entry.id === "MeyAxialCarousel") {
        if (value === null) {
          if (next.elements == null) {
            next.elements = resolveCarouselElements({ origin: (b.origin as "sun" | "lightning" | "gateway" | null | undefined) ?? "sun" });
          }
        } else {
          delete next.elements;
        }
      }
      return next;
    });
  };

  const toggleElement = (id: MeyElement) => {
    const current = (bag.elements as MeyElement[] | undefined) ?? [];
    if (current.includes(id)) {
      if (current.length <= 1) return;
      set("elements", current.filter((e) => e !== id));
    } else {
      set("elements", [...current, id]);
    }
  };

  const elementsDisabled = entry.id === "MeyAxialCarousel" && bag.origin !== null;

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <MeyCard>
        <div className="space-y-4 p-6">
          <h3 className="text-base font-semibold">Props</h3>
          {(entry.props ?? []).filter((p) => p.control && (!p.showWhen || p.showWhen(bag))).map((p) => {
            const c = p.control!;
            const v = bag[p.name];
            if (c.kind === "boolean") {
              return (
                <div key={p.name} className="flex items-center justify-between gap-2">
                  <Label title={p.description}>{p.name}</Label>
                  <Switch checked={v === true} onCheckedChange={(on) => set(p.name, on)} />
                </div>
              );
            }
            if (c.kind === "number") {
              return (
                <ControlRow key={p.name} prop={p}>
                  <Input
                    type="number"
                    min={c.min}
                    max={c.max}
                    step={c.step ?? 1}
                    value={typeof v === "number" ? v : ""}
                    placeholder={p.default ?? `${c.min ?? ""}–${c.max ?? ""}`}
                    onChange={(e) => set(p.name, e.target.value === "" ? undefined : Number(e.target.value))}
                  />
                </ControlRow>
              );
            }
            if (c.kind === "element") {
              return (
                <ControlRow key={p.name} prop={p}>
                  <Select value={typeof v === "string" ? v : "wheel"} onValueChange={(id) => set(p.name, id)}>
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
                </ControlRow>
              );
            }
            if (c.kind === "select") {
              return (
                <ControlRow key={p.name} prop={p}>
                  <Select
                    value={v === null || v === undefined ? NULL_SENTINEL : String(v)}
                    onValueChange={(raw) => (p.name === "origin" ? handleOrigin(raw) : set(p.name, raw === NULL_SENTINEL ? null : raw))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {c.options.map((o) => (
                        <SelectItem key={formatOption(o)} value={o === null ? NULL_SENTINEL : o}>
                          {formatOption(o)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </ControlRow>
              );
            }
            if (c.kind === "color") {
              return (
                <ControlRow key={p.name} prop={p}>
                  <input
                    type="color"
                    value={typeof v === "string" ? v : "#ff0606"}
                    onChange={(e) => set(p.name, e.target.value)}
                    className="h-8 w-full cursor-pointer rounded-md border bg-transparent"
                    aria-label={p.name}
                  />
                </ControlRow>
              );
            }
            // kind === "elements"
            const current = (v as MeyElement[] | undefined) ?? [];
            return (
              <ControlRow key={p.name} prop={p}>
                <div className="flex flex-wrap gap-1.5">
                  {ELEMENTS.map((e) => (
                    <MeyButton
                      key={e.id}
                      size="sm"
                      variant={current.includes(e.id) ? "default" : "outline"}
                      disabled={elementsDisabled}
                      onClick={() => toggleElement(e.id)}
                    >
                      {e.label}
                    </MeyButton>
                  ))}
                </div>
                {elementsDisabled && (
                  <p className="text-xs text-muted-foreground">Preset drives seating — pick null origin to customize.</p>
                )}
              </ControlRow>
            );
          })}
          <MeyButton
            variant="outline"
            className="w-full"
            onClick={() => {
              setBag(initialBag(entry));
              setEvents([]);
            }}
          >
            Reset
          </MeyButton>
        </div>
      </MeyCard>
      <div className="space-y-4">
        <MeyCard className="p-6">{renderTest(bag, onEvent)}</MeyCard>
        {events.length > 0 && (
          <MeyCard>
            <div className="space-y-3 p-6">
              <h3 className="text-base font-semibold">Events</h3>
              <ul className="space-y-1 font-mono text-xs">
                {events.map((e, i) => (
                  <li key={`${e}-${i}`} className={i === 0 ? "" : "text-muted-foreground"}>
                    {e}
                  </li>
                ))}
              </ul>
            </div>
          </MeyCard>
        )}
        <pre className="overflow-x-auto rounded-md bg-muted p-4 text-xs leading-relaxed">
          {toJsx(entry, bag)}
        </pre>
      </div>
    </div>
  );
}
