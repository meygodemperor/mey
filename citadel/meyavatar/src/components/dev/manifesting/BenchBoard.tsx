/**
 * v3 bench board — straight into the action. Three tabs, tiles and meters,
 * no headers, no flavour text.
 */
"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MeyActionButton,
  MeySkeletonText,
  MeyTabLabel,
  MeyTabs,
  MeyTabsContent,
  MeyTabsList,
  MeyTabsTrigger,
} from "@meymatrix/ui";
import {
  loadSampleBench,
  manifestingRecord,
  MEY_CONFIDENCE_PIPS,
  MEY_KIND_LABEL,
  MEY_LIKELIHOOD_LABEL,
  MEY_LIKELIHOOD_PIPS,
  MEY_OUTCOME_KIND_LABEL,
  MEY_STEP_PIPS,
  nameOf,
  nodesOfKind,
  resetBench,
  useMeyBench,
  type MeyElementNode,
  type MeyManifestingNode,
} from "@/lib/dev/manifesting";
import { DotMeter, ElementTile, OUTCOME_COLOR, OUTCOME_ICON, OutcomeKindTag, RunPips, KIND_ICON, PanelHead } from "./GameBits";
import type { MeyOutcomeKind } from "@/lib/dev/manifesting";

/** Distinct craft flavours on a manifestation, in first-appearance order. */
function uniqueKinds(node: MeyManifestingNode, nodes: MeyElementNode[]): MeyOutcomeKind[] {
  const seen: MeyOutcomeKind[] = [];
  for (const id of node.outcomeIds) {
    const n = nodes.find((c) => c.id === id);
    if (n?.kind === "outcome" && !seen.includes(n.outcomeKind)) seen.push(n.outcomeKind);
  }
  return seen;
}

function kindNames(node: MeyManifestingNode, nodes: MeyElementNode[], kind: MeyOutcomeKind): string {
  const names = node.outcomeIds
    .map((id) => nodes.find((n) => n.id === id))
    .filter((n) => n?.kind === "outcome" && n.outcomeKind === kind)
    .map((n) => n!.name)
    .join(", ");
  return `${MEY_OUTCOME_KIND_LABEL[kind]}: ${names}`;
}
import GameIcon from "./GameIcon";
import BenchRunRow from "./BenchRunRow";

type Tab = "manifesting" | "elements" | "attempts";

const TABS: Array<{ value: Tab; label: string; icon: Parameters<typeof GameIcon>[0]["name"] }> = [
  { value: "manifesting", label: "Manifestations", icon: "layers" },
  { value: "elements", label: "Resources", icon: "box" },
  { value: "attempts", label: "Attempts", icon: "flask" },
];

function initialTab(searchParams: URLSearchParams): Tab {
  const tab = searchParams.get("tab");
  return TABS.some((row) => row.value === tab) ? (tab as Tab) : "manifesting";
}

/** One manifesting as a game card: art block, name, target, icon stats. */
function ManifestingStrip({ node, nodes }: { node: MeyManifestingNode; nodes: MeyElementNode[] }) {
  const router = useRouter();
  const record = manifestingRecord(nodes, node.id);
  const ins = node.inputIds.map((id) => nameOf(nodes, id));
  const outs = node.outcomeIds
    .map((id) => nodes.find((n) => n.id === id))
    .filter((n) => n?.kind === "outcome");
  const outNames = outs.map((n) => (n?.kind === "outcome" ? `${n.name} · ${MEY_OUTCOME_KIND_LABEL[n.outcomeKind]}` : ""));
  const dominant = outs.find((n) => n?.kind === "outcome" && n.outcomeKind === "intended") ?? outs[0];
  const artColor = dominant?.kind === "outcome" ? OUTCOME_COLOR[dominant.outcomeKind] : "#868e96";

  return (
    <button
      type="button"
      onClick={() => router.push(`/dev/manifest/${node.id}`)}
      title={`${ins.length ? ins.join(" + ") : "?"} ▸ ${nameOf(nodes, node.targetId)}${outNames.length ? ` ▸ ${outNames.join(" · ")}` : ""}`}
      className="group grid w-full cursor-pointer gap-1.5 rounded-xl border border-av-line bg-card p-3 text-left shadow-sm transition-all outline-none hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-av-accent active:translate-y-0 active:shadow-sm"
      style={{ borderTop: `4px solid ${node.maturity === "routine" ? "var(--mey-accent)" : "rgba(26,11,11,0.25)"}` }}
      data-dev-strip
      data-dev-strip-id={node.id}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg"
          style={{ backgroundColor: `${artColor}1f`, border: `1px solid ${artColor}55`, color: artColor }}
          title={dominant?.kind === "outcome" ? `leads with ${dominant.name}` : "no crafts yet"}
        >
          <GameIcon name="layers" size={22} />
        </span>
        <span className="font-heading min-w-0 flex-1 truncate text-lg leading-tight font-bold">{node.name}</span>
        <span
          className="font-heading inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[0.65rem] font-bold tracking-widest uppercase"
          style={
            node.maturity === "routine"
              ? { backgroundColor: "var(--mey-accent)", color: "#fff" }
              : { border: "1px solid rgba(26,11,11,0.3)", opacity: 0.7 }
          }
        >
          {node.maturity === "routine" ? "routine" : "probe"}
        </span>
      </span>
      <span className="block min-w-0 truncate text-sm opacity-70">
        <span className="font-bold text-av-accent">▸</span> {nameOf(nodes, node.targetId)}
      </span>
      <span className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full" title="craft mix">
        {node.outcomeIds.map((id) => {
          const n = nodes.find((c) => c.id === id);
          const kind = n?.kind === "outcome" ? n.outcomeKind : null;
          return (
            <span
              key={id}
              className="h-full flex-1 transition-all group-hover:opacity-90"
              style={{ backgroundColor: kind ? OUTCOME_COLOR[kind] : "rgba(26,11,11,0.12)" }}
              title={n?.kind === "outcome" ? `${n.name} · ${MEY_OUTCOME_KIND_LABEL[n.outcomeKind]}` : "unknown"}
            />
          );
        })}
      </span>
      <span className="flex items-center gap-2">
        <RunPips runs={record.runs} hits={record.hits} tooFew={record.tooFew} since={record.lastRun} />
        <span className="inline-flex items-center gap-1 text-xs opacity-80" title={`${node.inputIds.length} resources in, ${node.outcomeIds.length} crafts out`}>
          <GameIcon name="box" size={12} />
          {node.inputIds.length}
          <GameIcon name="drop" size={12} />
          {node.outcomeIds.length}
        </span>
        <span className="ml-auto inline-flex items-center gap-1">
          {uniqueKinds(node, nodes).map((kind) => (
            <span key={kind} title={kindNames(node, nodes, kind)} style={{ color: OUTCOME_COLOR[kind] }}>
              <GameIcon name={OUTCOME_ICON[kind]} size={13} />
            </span>
          ))}
          <span className="inline-flex items-center gap-1 text-xs font-bold opacity-0 transition-opacity group-hover:opacity-60">
            <GameIcon name="arrow" size={12} />
          </span>
        </span>
      </span>
    </button>
  );
}

const ELEMENT_GROUPS = ["target", "input", "step", "outcome", "condition", "unknown", "hypothesis", "lesson"] as const;

function ElementsGrid({ nodes }: { nodes: MeyElementNode[] }) {
  const router = useRouter();
  return (
    <div className="grid gap-4">
      {ELEMENT_GROUPS.map((kind) => {
        const group = nodes.filter((n) => n.kind === kind);
        if (group.length === 0) return null;
        return (
          <div key={kind} className="grid gap-2">
            <PanelHead icon={KIND_ICON[kind]}>
              {MEY_KIND_LABEL[kind]} · {group.length}
            </PanelHead>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {group.map((node) => (
                <ElementTile
                  key={node.id}
                  node={node}
                  stat={<ElementStat node={node} />}
                  hideKind={node.kind === "outcome"}
                  edge={node.kind === "outcome" ? OUTCOME_COLOR[node.outcomeKind] : undefined}
                  onClick={
                    node.kind === "manifesting" ? () => router.push(`/dev/manifest/${node.id}`) : undefined
                  }
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ElementStat({ node }: { node: MeyElementNode }) {
  switch (node.kind) {
    case "outcome":
      return (
        <span className="inline-flex items-center gap-1.5">
          <OutcomeKindTag kind={node.outcomeKind} />
          <DotMeter filled={MEY_LIKELIHOOD_PIPS[node.likelihood]} label={MEY_LIKELIHOOD_LABEL[node.likelihood]} />
        </span>
      );
    case "step":
      return <DotMeter filled={MEY_STEP_PIPS[node.certainty]} total={3} label={node.certainty} />;
    case "hypothesis":
      return <DotMeter filled={MEY_CONFIDENCE_PIPS[node.confidence]} total={3} label={node.confidence} />;
    case "input":
      return <span className="text-xs opacity-60">{node.role === "tool" ? "kept" : "used"}</span>;
    case "unknown":
      return <span className="text-xs opacity-60">open</span>;
    default:
      return null;
  }
}

/** One run as a status row: frozen calls ▸ observed crafts. */
function RunRow({ attempt, nodes }: { attempt: import("@/lib/dev/manifesting").MeyAttemptNode; nodes: MeyElementNode[] }) {
  return <BenchRunRow attempt={attempt} nodes={nodes} />;
}

export default function BenchBoard() {
  const searchParams = useSearchParams();
  const nodes = useMeyBench();
  const [tab, setTab] = useState<Tab>(() => initialTab(searchParams));

  const views = useMemo(() => {
    if (!nodes) return null;
    return {
      manifesting: nodesOfKind(nodes, "manifesting"),
      elements: nodes.filter((n) => n.kind !== "manifesting" && n.kind !== "attempt"),
      attempts: nodesOfKind(nodes, "attempt").sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    } as const;
  }, [nodes]);

  if (nodes === null || views === null) {
    return (
      <div className="grid gap-4" aria-label="Opening the bench">
        <MeySkeletonText element="sun" lines={4} />
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4">
      <MeyTabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <MeyTabsList className="max-w-full">
          {TABS.map((row) => (
            <MeyTabsTrigger
              key={row.value}
              value={row.value}
              aria-label={`${row.label} (${views[row.value].length})`}
              title={`${row.label} (${views[row.value].length})`}
            >
              <MeyTabLabel
                value={row.value}
                icon={<GameIcon name={row.icon} size={15} />}
                label={
                  <>
                    {row.label} ({views[row.value].length})
                  </>
                }
                badge={views[row.value].length}
              />
            </MeyTabsTrigger>
          ))}
        </MeyTabsList>

        {TABS.map((row) => (
          <MeyTabsContent key={row.value} value={row.value} className="grid gap-2">
            {views[row.value].length === 0 ? (
              <div className="grid gap-3 py-4 text-center">
                <p className="m-0 flex justify-center opacity-30">
                  <GameIcon name="layers" size={40} />
                </p>
                <p className="av-body m-0 opacity-70">Empty bench.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <MeyActionButton
                    element="sun"
                    color="water"
                    icon="plus"
                    label="Load sample bench"
                    text="Load sample"
                    onClick={() => loadSampleBench()}
                  />
                  <MeyActionButton
                    element="sun"
                    color="cross"
                    icon="x"
                    label="Clear bench"
                    text="Clear"
                    onClick={() => {
                      if (window.confirm("Clear the whole bench?")) resetBench();
                    }}
                  />
                </div>
              </div>
            ) : row.value === "manifesting" ? (
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {views.manifesting.map((m) => (
                  <ManifestingStrip key={m.id} node={m} nodes={nodes} />
                ))}
              </div>
            ) : row.value === "elements" ? (
              <ElementsGrid nodes={views.elements} />
            ) : (
              views.attempts.map((a) => <RunRow key={a.id} attempt={a} nodes={nodes} />)
            )}
          </MeyTabsContent>
        ))}
      </MeyTabs>
    </div>
  );
}
