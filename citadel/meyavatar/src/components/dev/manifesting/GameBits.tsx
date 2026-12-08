/**
 * Shared game-UI bits for the v3 manifesting bench: pip meters, kind
 * badges, slot tiles. Stats, not sentences.
 */
"use client";

import { MeyCard, MeyEye, MeyEyeTag } from "@meymatrix/ui";
import {
  eyeOf,
  MEY_KIND_LABEL,
  MEY_OUTCOME_KIND_LABEL,
  type MeyElementKind,
  type MeyElementNode,
  type MeyOutcomeKind,
} from "@/lib/dev/manifesting";
import GameIcon, { type GameIconName } from "./GameIcon";

/** One icon per kind — the bench's visual vocabulary. */
export const KIND_ICON: Record<MeyElementKind, GameIconName> = {
  target: "target",
  input: "box",
  step: "arrow",
  outcome: "drop",
  condition: "pin",
  manifesting: "layers",
  attempt: "flask",
  observation: "file",
  hypothesis: "bulb",
  unknown: "help",
  prediction: "clock",
  lesson: "star",
};

/** 5-dot meter. Value in title hover only. */
export function DotMeter({ filled, total = 5, label, light }: { filled: number; total?: number; label: string; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1" title={label} aria-label={label}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={i < filled ? "h-2 w-2 rounded-full bg-av-accent" : "h-2 w-2 rounded-full"}
          style={i < filled ? { boxShadow: light ? "0 0 6px rgba(255,68,0,0.8)" : undefined } : { backgroundColor: light ? "rgba(250,248,246,0.25)" : "rgba(26,11,11,0.15)" }}
        />
      ))}
    </span>
  );
}

/** 3-dot confidence meter. */
export function ConfMeter({ filled, label }: { filled: number; label: string }) {
  return <DotMeter filled={filled} total={3} label={label} />;
}

export function KindBadge({ kind }: { kind: MeyElementKind }) {
  return (
    <MeyEyeTag element="sun" variant={kind === "unknown" ? "accent" : "outline"} size="sm" className="shrink-0">
      <span className="inline-flex items-center gap-1">
        <GameIcon name={KIND_ICON[kind]} size={11} />
        {MEY_KIND_LABEL[kind]}
      </span>
    </MeyEyeTag>
  );
}

export const OUTCOME_ICON: Record<MeyOutcomeKind, GameIconName> = {
  intended: "check",
  byproduct: "arrow",
  waste: "box",
  hazard: "alert",
  surprise: "bolt",
};

/** Game-rarity colors per craft flavour. */
export const OUTCOME_COLOR: Record<MeyOutcomeKind, string> = {
  intended: "#ff4400",
  byproduct: "#2f9e44",
  waste: "#868e96",
  hazard: "#e03131",
  surprise: "#9c36b5",
};

/** The specific craft flavour: craft / side / scrap / risk / ???. */
export function OutcomeKindTag({ kind }: { kind: MeyOutcomeKind }) {
  return (
    <span
      className="inline-flex items-center gap-0.5 text-[0.65rem] font-bold tracking-wider uppercase"
      style={{ color: OUTCOME_COLOR[kind] }}
    >
      <GameIcon name={OUTCOME_ICON[kind]} size={10} />
      {MEY_OUTCOME_KIND_LABEL[kind]}
    </span>
  );
}
/** The bench panel — a light workbench surface grouping the bench.
 * Quiet by design: the cards carry the information, not the frame. */
export function BenchPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-av-line p-3 sm:p-5" style={{ backgroundColor: "#f3efe9" }}>
      <div className="relative grid gap-4">{children}</div>
    </div>
  );
}

/** Small section head: icon + plain label. No ticket, no shout. */
export function PanelHead({ icon, children }: { icon: GameIconName; children: React.ReactNode }) {
  return (
    <p className="m-0 justify-self-start text-sm font-bold opacity-70">
      <span className="inline-flex items-center gap-1.5">
        <GameIcon name={icon} size={13} />
        {children}
      </span>
    </p>
  );
}

/** Old names kept working; the dark arena is gone. */
export const BenchArena = BenchPanel;
export const ArenaHead = PanelHead;
export function RunPips({ runs, hits, tooFew, light, since }: { runs: number; hits: number; tooFew: boolean; light?: boolean; since?: string | null }) {
  const tone = light ? { color: "#faf8f6" } : undefined;
  let ago: string | null = null;
  if (since) {
    const days = Math.max(0, Math.round((Date.now() - Date.parse(since)) / 86_400_000));
    ago = days <= 0 ? "today" : days === 1 ? "1d ago" : `${days}d ago`;
  }
  if (runs === 0)
    return (
      <span className="opacity-60" style={tone} title="no runs yet">
        ○○○
      </span>
    );
  const pips = Math.min(runs, 5);
  const filled = Math.round((hits / Math.max(runs, 1)) * pips);
  return (
    <span
      className="inline-flex items-center gap-1"
      style={tone}
      title={tooFew ? `${runs} runs · too few to tell` : `${hits} of ${runs}`}
    >
      <DotMeter filled={filled} total={pips} label={`${hits} of ${runs}`} light={light} />
      <span className="text-xs opacity-60">
        {hits}/{runs}
      </span>
      {ago && <span className="text-xs opacity-60">· {ago}</span>}
    </span>
  );
}

/** One inventory-style tile. */
export function ElementTile({
  node,
  stat,
  extra,
  hideKind,
  edge,
  onClick,
}: {
  node: MeyElementNode;
  stat?: React.ReactNode;
  extra?: React.ReactNode;
  /** Hide the generic kind badge when `extra` already names the flavour. */
  hideKind?: boolean;
  /** Colored left edge (game-rarity coding). */
  edge?: string;
  onClick?: () => void;
}) {
  const edgeStyle = edge ? { "--card-pad": "0.6rem", borderLeft: `4px solid ${edge}` } as React.CSSProperties : { "--card-pad": "0.6rem" } as React.CSSProperties;
  const inner = (
    <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-left">
      <span
        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg"
        style={{ background: "rgba(255,68,0,0.08)", border: "1px solid rgba(255,68,0,0.20)" }}
      >
        {node.eye ? (
          <MeyEye element={node.eye} size={22} emblem label={node.eye} />
        ) : (
          <span aria-hidden="true" className="font-heading text-sm leading-none font-bold opacity-50">
            ?
          </span>
        )}
      </span>
      <div className="grid min-w-0 gap-0.5">
        <p className="font-heading m-0 truncate text-base leading-tight font-bold">{node.name}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {!hideKind && <KindBadge kind={node.kind} />}
          {extra}
          {stat}
        </div>
      </div>
    </div>
  );

  if (!onClick) {
    return (
      <MeyCard element={eyeOf(node)} className="min-w-0" style={edgeStyle}>
        {inner}
      </MeyCard>
    );
  }
  return (
    <MeyCard
      element={eyeOf(node)}
      interactive
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("button, a")) return;
        onClick();
      }}
      className="min-w-0 cursor-pointer transition-all outline-none hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-av-accent"
      style={edgeStyle}
    >
      {inner}
    </MeyCard>
  );
}

/** Empty dashed slot — a locked slot, not a paragraph. */
export function EmptySlot({ label }: { label: string }) {
  return (
    <MeyCard element="sun" className="border-dashed opacity-60" style={{ "--card-pad": "0.6rem" } as React.CSSProperties}>
      <p className="m-0 truncate text-center text-sm font-bold">? {label}</p>
    </MeyCard>
  );
}
