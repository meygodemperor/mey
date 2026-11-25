"use client";

import { useEffect, useRef, useState } from "react";
import { MeyEye, type EyeVariant } from "@/eye";
import CastButton, { SpellCrown } from "@/components/CastButton";
import { TagBox } from "@/components/comic";
import { RITES } from "@/components/RiteRecord";
import { GLYPH_META, type GlyphId } from "@/lib/spell-registry";
import { toEyeMotion, useTheme } from "@/lib/store";

export type TrainingType = "failure" | "labor" | "exercise" | "reading" | "meditation" | "transcend" | "power";

export interface TrainingEntry {
  type: TrainingType;
  values: Record<string, string | number>;
}

interface TabDef {
  id: TrainingType;
  label: string;
  variant: EyeVariant;
  brand: string;
}

/** Navbar order: LEFT citadel/trials/challenge, RIGHT saga/meditation/transcend, + god center. */
const TABS: TabDef[] = [
  { id: "failure", label: "Failure", variant: "vanguard", brand: "#ff0066" },
  { id: "labor", label: "Labor", variant: "foundry", brand: "#cc00ff" },
  { id: "exercise", label: "Exercise", variant: "cult", brand: "#FFE600" },
  { id: "reading", label: "Reading", variant: "hero", brand: "#0066ff" },
  { id: "meditation", label: "Meditation", variant: "buddy", brand: "#22e06a" },
  { id: "transcend", label: "Transcend", variant: "empire", brand: "#44ffff" },
  { id: "power", label: "Power", variant: "god", brand: "#ff0606" },
];

const RECORDS = ["steady", "clear", "heavy", "bright", "spent"] as const;
const STATES = ["begun", "fulfilled", "abandoned"] as const;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-left">
      <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-text-muted)]">{label}</span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-lg border-2 border-[#1a0b0b] bg-white px-3 py-2 text-sm text-[#1a0b0b] shadow-[3px_3px_0_#1a0b0b]";

function RecordFields({ prefix }: { prefix: string }) {
  return (
    <>
      <Field label="The Record">
        <select name={`${prefix}.record`} className={inputCls} defaultValue="steady">
          {RECORDS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </Field>
      <Field label="Your own words">
        <textarea name={`${prefix}.note`} rows={2} placeholder="your own words…" className={inputCls} />
      </Field>
    </>
  );
}

function MeditationForm() {
  return (
    <div className="space-y-3">
      <Field label="Duration (min)">
        <select name="meditation.duration" className={inputCls} defaultValue="10">
          {["5", "10", "20", "30", "60"].map((d) => (
            <option key={d} value={d}>{d}m</option>
          ))}
        </select>
      </Field>
      <Field label="The Form">
        <select name="meditation.form" className={inputCls} defaultValue="breath">
          {["mindfulness", "breath", "body-scan", "mantra", "custom"].map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </Field>
      <RecordFields prefix="meditation" />
    </div>
  );
}

function ReadingForm() {
  return (
    <div className="space-y-3">
      <Field label="The Text">
        <select name="reading.text" className={inputCls} defaultValue="meditations">
          {["gita", "upanishads", "dhammapada", "tao", "meditations", "custom"].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="The Leaves (pages)">
        <input name="reading.leaves" type="number" min={0} defaultValue={10} className={inputCls} />
      </Field>
      <RecordFields prefix="reading" />
    </div>
  );
}

function ExerciseForm() {
  const [form, setForm] = useState("pushups");
  const timeForms = new Set(["running", "walking", "cycling", "yoga"]);
  return (
    <div className="space-y-3">
      <Field label="The Form">
        <select name="exercise.form" className={inputCls} value={form} onChange={(e) => setForm(e.target.value)}>
          {["running", "walking", "cycling", "yoga", "pushups", "squats", "weights", "custom"].map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </Field>
      <Field label={`The Measure (${timeForms.has(form) ? "min" : "reps"})`}>
        <input name="exercise.measure" type="number" min={0} defaultValue={20} className={inputCls} />
      </Field>
      <Field label="The State">
        <select name="exercise.state" className={inputCls} defaultValue="fulfilled">
          {STATES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </Field>
      <RecordFields prefix="exercise" />
    </div>
  );
}

function LaborForm() {
  return (
    <div className="space-y-3">
      <Field label="The Charge">
        <select name="labor.charge" className={inputCls} defaultValue="forge">
          {["forge", "hearth", "garden", "haul", "mend", "custom"].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="The State">
        <select name="labor.state" className={inputCls} defaultValue="begun">
          {STATES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </Field>
      <RecordFields prefix="labor" />
    </div>
  );
}

function FailureForm() {
  return (
    <div className="space-y-3">
      <Field label="The Struggle">
        <textarea name="failure.struggle" rows={2} placeholder="bring one struggle…" className={inputCls} />
      </Field>
      <Field label="The Blessing">
        <textarea name="failure.blessing" rows={2} placeholder="leave one blessing…" className={inputCls} />
      </Field>
      <Field label="What does it want to teach?">
        <textarea name="failure.lesson" rows={2} placeholder="what does this failure want to teach?" className={inputCls} />
      </Field>
    </div>
  );
}

function TranscendForm() {
  return (
    <div className="space-y-3">
      <Field label="Name your power">
        <input name="transcend.power" type="text" placeholder="e.g. Stillness" className={inputCls} />
      </Field>
      <Field label="Attention given (min)">
        <input name="transcend.minutes" type="number" min={0} defaultValue={10} className={inputCls} />
      </Field>
      <Field label="Note">
        <textarea name="transcend.note" rows={2} placeholder="how did you feed it today?" className={inputCls} />
      </Field>
    </div>
  );
}

function SideEye({ t, selected, onPick, eyeMotion }: {
  t: TabDef;
  selected: boolean;
  onPick: () => void;
  eyeMotion: "auto" | "full" | "off";
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      title={t.label}
      onClick={onPick}
      className="flex flex-col items-center gap-0.5 px-0 transition-transform hover:-translate-y-0.5 sm:px-1"
    >
      <span className="block w-7 sm:w-9">
        <MeyEye variant={t.variant} fluid glow={false} motion={eyeMotion} label={t.label} />
      </span>
      <span className="hidden font-mono text-[8px] uppercase tracking-wide sm:block">{t.label.slice(0, 5)}</span>
    </button>
  );
}

export default function HeroTrainingDialog({
  open,
  onClose,
  initialTab = "meditation",
  onEntry,
}: {
  open: boolean;
  onClose: () => void;
  initialTab?: TrainingType;
  onEntry?: (e: TrainingEntry) => void;
}) {
  const [tab, setTab] = useState<TrainingType>(initialTab);
  const [sealed, setSealed] = useState(false);
  const eyeMotion = toEyeMotion(useTheme((s) => s.motion));
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSealed(false);
    openerRef.current = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("button, select, input, textarea")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      openerRef.current?.focus?.();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;
  const active = TABS.find((t) => t.id === tab) ?? TABS[4];
  const rest = TABS.filter((t) => t.id !== tab);
  const rite = RITES.find((r) => r.tab === tab);
  const spell: GlyphId[] = rite ? ["sun", "earth", rite.slot] : [];
  // Panel wears the 2nd sigil's color — every dialog cast is sun·earth·*.
  const secondBrand = spell.length > 1 ? GLYPH_META[spell[1]].brand : "#cc00ff";

  const submit = (fd: FormData): TrainingEntry => {
    const values: Record<string, string | number> = {};
    fd.forEach((v, k) => {
      if (k.startsWith(`${tab}.`)) values[k.slice(tab.length + 1)] = String(v);
    });
    return { type: tab, values };
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/30 p-4" onClick={onClose} role="presentation">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Hero training — ${active.label}`}
        onClick={(e) => e.stopPropagation()}
        className="landing-card max-h-[90dvh] w-full max-w-lg overflow-y-auto p-6"
        style={{ borderTop: `8px solid ${secondBrand}` }}
      >
        {/* the second glyph (earth) names the spell: every sun·earth·*
            cast is HERO TRAINING. Close rides below the nametag. */}
        <div className="relative flex flex-col items-center pb-6" role="img" aria-label="Hero Training — earth, the second glyph">
          <SpellCrown sequence={spell} className="absolute left-1/2 top-0 z-10 -translate-x-1/2" />
          <MeyEye
            variant="foundry"
            size={112}
            float={false}
            glow={false}
            sticker={{ width: 6, edgeWidth: 12 }}
            motion={eyeMotion}
            label="Hero Training — earth, the second glyph"
          />
          <TagBox color="red" size="lg" tint="#cc00ff" className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap">
            Hero Training
          </TagBox>
        </div>
        <div className="-mt-2 flex justify-center">
          <button type="button" onClick={onClose} className="tagbox tagbox--paper relative z-10 text-xs transition-transform hover:-translate-y-0.5">
            Close
          </button>
        </div>
        {/* shrine picker — selected enthroned center, big with sticker,
            the rest flanking; position + size + sticker select, no borders */}
        <div className="mt-4 flex items-center justify-center gap-1 sm:gap-2" role="tablist" aria-label="Training type">
          <div className="flex flex-1 items-center justify-around">
            {rest.slice(0, 3).map((t) => (
              <SideEye key={t.id} t={t} selected={false} onPick={() => { setTab(t.id); setSealed(false); }} eyeMotion={eyeMotion} />
            ))}
          </div>
          <div className="relative flex w-12 shrink-0 flex-col items-center sm:w-20" role="tab" aria-selected="true" aria-label={active.label}>
            <span className="nav-sigil block w-full" style={{ filter: `drop-shadow(0 0 12px ${active.brand}59)` }}>
              <MeyEye
                variant={active.variant}
                fluid
                float={false}
                bodyMotion="still"
                glow={active.brand}
                sticker={{ width: 6, edgeWidth: 12 }}
                motion={eyeMotion}
                label={active.label}
              />
              </span>
            <span className="mt-1 font-[family-name:var(--font-heading)] text-sm font-bold uppercase">{active.label}</span>
          </div>
          <div className="flex flex-1 items-center justify-around">
            {rest.slice(3).map((t) => (
              <SideEye key={t.id} t={t} selected={false} onPick={() => { setTab(t.id); setSealed(false); }} eyeMotion={eyeMotion} />
            ))}
          </div>
        </div>
        {sealed ? (
          <div className="mt-6 rounded-lg border-2 border-[#1a0b0b] bg-white p-4 text-center shadow-[4px_4px_0_#1a0b0b]">
            <p className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase">Sealed — frontend only</p>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">No persist yet. The ascension backend will log this cast.</p>
            <button type="button" onClick={onClose} className="btn-burst mt-4">Done</button>
          </div>
        ) : tab === "power" ? (
          <div className="mt-4 rounded-lg border-2 border-[#1a0b0b] bg-white p-4 text-left shadow-[4px_4px_0_#1a0b0b]">
            <p className="text-sm text-[var(--color-text-muted)]">
              Power is computed — the sun at the center. Seal the other six lights and watch it wake. No entry needed here.
            </p>
            <button type="button" onClick={onClose} className="btn-paper mt-4">Back</button>
          </div>
        ) : (
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              onEntry?.(submit(new FormData(e.currentTarget)));
              setSealed(true);
            }}
          >
            {tab === "meditation" && <MeditationForm />}
            {tab === "reading" && <ReadingForm />}
            {tab === "exercise" && <ExerciseForm />}
            {tab === "labor" && <LaborForm />}
            {tab === "failure" && <FailureForm />}
            {tab === "transcend" && <TranscendForm />}
            <div className="mt-5 flex flex-col items-center">
              <CastButton type="submit" sequence={spell} name="Manifest" />
              <button type="button" onClick={onClose} className="tagbox tagbox--paper relative z-10 -mt-2 text-xs transition-transform hover:-translate-y-0.5">
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
