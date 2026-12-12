/**
 * One manifesting as a workbench: resource slots left, the manifestation center,
 * crafts right. Runs below; log + fork actions at the rail.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MeyActionButton,
  MeyButton,
  MeyCard,
  MeyFABSection,
  MeySkeletonText,
  MeyTabLabel,
  MeyTabs,
  MeyTabsContent,
  MeyTabsList,
  MeyTabsTrigger,
} from "@meymatrix/ui";
import {
  eyeOf,
  forkManifesting,
  manifestingForks,
  manifestingRecord,
  manifestingRuns,
  MEY_LIKELIHOOD_LABEL,
  MEY_LIKELIHOOD_PIPS,
  nameOf,
  useMeyBench,
  useMeyBenchNode,
} from "@/lib/dev/manifesting";
import { DotMeter, ElementTile, EmptySlot, OUTCOME_COLOR, OutcomeKindTag, RunPips, BenchArena, PanelHead } from "./GameBits";
import GameIcon from "./GameIcon";
import RunDialog from "./RunDialog";
import BenchRunRow from "./BenchRunRow";

function Head({ icon, children }: { icon: Parameters<typeof GameIcon>[0]["name"]; children: React.ReactNode }) {
  return <PanelHead icon={icon}>{children}</PanelHead>;
}

function SlotList({ ids, nodes, empty }: { ids: string[]; nodes: ReturnType<typeof useMeyBench>; empty: string }) {
  if (!nodes) return null;
  if (ids.length === 0) return <EmptySlot label={empty} />;
  return (
    <>
      {ids.map((id) => {
        const node = nodes.find((n) => n.id === id);
        if (!node) return <EmptySlot key={id} label="missing" />;
        let stat: React.ReactNode = null;
        let extra: React.ReactNode = null;
        if (node.kind === "outcome") {
          stat = <DotMeter filled={MEY_LIKELIHOOD_PIPS[node.likelihood]} label={MEY_LIKELIHOOD_LABEL[node.likelihood]} />;
          extra = <OutcomeKindTag kind={node.outcomeKind} />;
        } else if (node.kind === "step") {
          stat = <span className="text-xs opacity-60">{node.certainty}</span>;
        } else if (node.kind === "input") {
          stat = <span className="text-xs opacity-60">{node.role === "tool" ? "kept" : "used"}</span>;
        } else if (node.kind === "unknown") {
          stat = <span className="text-xs opacity-60">open</span>;
        }
        return <ElementTile key={id} node={node} stat={stat} extra={extra} hideKind={node.kind === "outcome"} edge={node.kind === "outcome" ? OUTCOME_COLOR[node.outcomeKind] : undefined} />;
      })}
    </>
  );
}

export default function ManifestingDetail({ id }: { id: string }) {
  const router = useRouter();
  const node = useMeyBenchNode(id);
  const nodes = useMeyBench();
  const [runOpen, setRunOpen] = useState(false);
  const [detailTab, setDetailTab] = useState("build");

  if (node === undefined || nodes === null) {
    return (
      <div className="grid gap-4" aria-label="Opening the manifestation">
        <MeySkeletonText element="sun" lines={5} />
      </div>
    );
  }

  if (node === null || node.kind !== "manifesting") {
    return (
      <div className="grid justify-items-center gap-2 py-6 text-center">
        <span className="opacity-30">
          <GameIcon name="help" size={40} />
        </span>
        <p className="av-body m-0">Gone.</p>
        <div className="flex justify-center">
          <MeyActionButton element="sun" color="water" icon="arrowLeft" label="Back" text="Back" href="/dev/manifest" />
        </div>
      </div>
    );
  }

  const record = manifestingRecord(nodes, node.id);
  const runs = manifestingRuns(nodes, node.id);
  const forks = manifestingForks(nodes, node.id);

  return (
    <BenchArena>
    <div className="grid gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 className="av-h3 m-0 min-w-0 flex-1">{node.name}</h2>
          <span
            className="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-heading text-[0.65rem] font-bold tracking-widest uppercase"
            style={
              node.maturity === "routine"
                ? { backgroundColor: "var(--mey-accent)", color: "#fff" }
                : { border: "1px solid rgba(250,248,246,0.4)", color: "#faf8f6", opacity: 0.8 }
            }
          >
            {node.maturity === "probe" ? "probe" : "routine"}
          </span>
          <RunPips runs={record.runs} hits={record.hits} tooFew={record.tooFew} since={record.lastRun} />
        </div>

        <MeyTabs value={detailTab} onValueChange={setDetailTab} className="grid min-w-0 gap-3">
          <MeyTabsList
            className="max-w-full"
            style={{ border: 0, background: "transparent", boxShadow: "none", padding: 0 }}
          >
            <MeyTabsTrigger value="build" aria-label="Build" title="Build">
              <MeyTabLabel value="build" icon={<GameIcon name="layers" size={15} />} label="Build" />
            </MeyTabsTrigger>
            <MeyTabsTrigger value="crafts" aria-label={`Crafts, ${node.outcomeIds.length}`} title="Crafts">
              <MeyTabLabel value="crafts" icon={<GameIcon name="drop" size={15} />} label={`Crafts · ${node.outcomeIds.length}`} badge={node.outcomeIds.length} />
            </MeyTabsTrigger>
            <MeyTabsTrigger value="runs" aria-label={`Runs, ${runs.length}`} title="Runs">
              <MeyTabLabel value="runs" icon={<GameIcon name="flask" size={15} />} label={`Runs · ${runs.length}`} badge={runs.length} />
            </MeyTabsTrigger>
          </MeyTabsList>

          <MeyTabsContent value="build" className="grid content-start gap-2">
            <div className="grid content-start gap-2">
              <Head icon="box">resources · {node.inputIds.length}</Head>
              <SlotList ids={node.inputIds} nodes={nodes} empty="resource" />
            </div>
            {node.stepIds.length > 0 && <SlotList ids={node.stepIds} nodes={nodes} empty="process" />}
            {node.conditionIds.length > 0 && (
              <div className="grid gap-2">
                <Head icon="pin">condition</Head>
                <SlotList ids={node.conditionIds} nodes={nodes} empty="condition" />
              </div>
            )}
            {node.unknownIds.length > 0 && (
              <div className="grid gap-2">
                <Head icon="help">mystery</Head>
                <SlotList ids={node.unknownIds} nodes={nodes} empty="mystery" />
              </div>
            )}
          </MeyTabsContent>

          <MeyTabsContent value="crafts" className="grid content-start gap-2">
            <div className="grid content-start gap-2">
              <Head icon="layers">manifestation ▸ {nameOf(nodes, node.targetId)}</Head>
              <MeyCard
                element={eyeOf(node)}
                className="text-center"
                style={
                  {
                    "--card-pad": "0.8rem",
                    border: "2px solid var(--mey-accent)",
                  } as React.CSSProperties
                }
              >
                <p className="m-0 flex justify-center" style={{ color: "var(--mey-accent)" }}>
                  <GameIcon name="layers" size={30} />
                </p>
                <p className="font-heading m-0 mt-1 text-sm font-bold tracking-widest uppercase opacity-80">
                  {node.inputIds.length} in ▸ {node.outcomeIds.length} out
                </p>
                {node.note && <p className="av-fineprint m-0 mt-1 opacity-70">{node.note}</p>}
              </MeyCard>
            </div>
            <div className="grid content-start gap-2">
              <Head icon="drop">crafts · {node.outcomeIds.length}</Head>
              <SlotList
                ids={[
                  ...node.outcomeIds.map((oid) => {
                    const o = nodes.find((n) => n.id === oid);
                    return o?.kind === "outcome" && o.outcomeKind === "intended" ? oid : null;
                  }).filter((x): x is string => x !== null),
                  ...node.outcomeIds.filter((oid) => {
                    const o = nodes.find((n) => n.id === oid);
                    return !(o?.kind === "outcome" && o.outcomeKind === "intended");
                  }),
                ]}
                nodes={nodes}
                empty="craft"
              />
            </div>
          </MeyTabsContent>

          <MeyTabsContent value="runs" className="grid content-start gap-2">
            <div className="grid gap-2">
              <Head icon="flask">runs · {runs.length}</Head>
              {runs.length === 0 ? (
                <p className="av-body m-0 flex items-center gap-2 opacity-60">
                  <GameIcon name="flask" size={16} /> No runs. The manifestation is a plan until something is tried.
                </p>
              ) : (
                <div className="relative grid gap-2 pl-4">
                  <span
                    aria-hidden="true"
                    className="absolute top-2 bottom-2 left-[5px] w-[2px] rounded-full"
                    style={{ background: "linear-gradient(to bottom, var(--mey-accent), rgba(255,68,0,0.1))" }}
                  />
                  {runs.map((run) => (
                    <div key={run.id} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute top-4 -left-4 h-[9px] w-[9px] rounded-full border-2"
                        style={{ borderColor: "var(--mey-accent)", backgroundColor: "var(--mey-text)", left: "-15px" }}
                      />
                      <BenchRunRow attempt={run} nodes={nodes} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {forks.length > 0 && (
              <div className="grid gap-1">
                <Head icon="fork">forks</Head>
                {forks.map((fork) => (
                  <p key={fork.id} className="av-body m-0">
                    <MeyButton
                      type="button"
                      variant="link"
                      size="sm"
                      className="p-0"
                      onClick={() => router.push(`/dev/manifest/${fork.id}`)}
                    >
                      {fork.name}
                    </MeyButton>
                  </p>
                ))}
              </div>
            )}

            {node.metaIds.length > 0 && (
              <p className="av-fineprint m-0 opacity-70">
                About: {node.metaIds.map((mid) => nameOf(nodes, mid)).join(", ")}
              </p>
            )}
          </MeyTabsContent>
        </MeyTabs>

        <div className="flex flex-wrap gap-2">
          <MeyActionButton element="sun" color="water" icon="plus" label="Log a run" text="Run" onClick={() => setRunOpen(true)} />
          <MeyActionButton
            element="sun"
            icon="pencil"
            label="Fork this manifestation"
            text="Fork"
            onClick={() => {
              const fork = forkManifesting(node.id);
              if (fork) router.push(`/dev/manifest/${fork.id}`);
            }}
          />
        </div>
      </div>

      <RunDialog open={runOpen} manifesting={node} nodes={nodes} onClose={() => setRunOpen(false)} />

      <MeyFABSection
        element="sun"
        items={[
          { id: "run", label: "Log run", icon: "plus", color: "water", onClick: () => setRunOpen(true) },
          { id: "back", label: "Back to bench", icon: "arrowLeft", color: "cross", onClick: () => router.push("/dev/manifest") },
        ]}
      />
    </BenchArena>
  );
}
