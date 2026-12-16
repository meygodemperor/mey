/**
 * The manifest stage — manifestations (recipe instances) in a MeyActionCard
 * list on the left, the selected manifestation's graph + completable leaves
 * on the right. Rows come from the synced manifestations store (seeded with
 * the MeyAvatar Festival and one Christmas-gift instance per recipient);
 * completing nodes writes through `src/lib/manifest.ts`, and the cloud
 * quest evaluator converges bound quest parts from those writes.
 */
"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  MeyActionButton,
  MeyActionCard,
  MeyDialog,
  MeyEye,
  MeyInput,
  MeyLabel,
  MeyMasterDetailLayout,
  MeyTabLabel,
  MeyTabs,
  MeyTabsContent,
  MeyTabsList,
  MeyTabsTrigger,
  MeyTextarea,
  SHARED_VIEW_BOX,
  viewportForEye,
  type MeyGatewayElement,
} from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import GameIcon from "@/components/dev/manifesting/GameIcon";
import {
  completeMeyManifestNode,
  meyManifestationsStore,
  setMeyManifestationParams,
  toggleMeyManifestMystery,
  type MeyManifestationRow,
} from "@/lib/manifest";
import {
  getMeyManifestRecipe,
  manifestNodeState,
  type MeyManifestNode,
} from "@/lib/manifest-recipes";

const HEIGHT_STYLE = {
  ["--mey-master-detail-height"]: "calc(100dvh - var(--mey-wallpaper-inset, 0px) - 11.25rem)",
  ["--mey-master-detail-max"]: "77.5rem",
} as CSSProperties;

const CARD_EYE_SIZE = 33;
const CARD_FRAME_WIDTH = viewportForEye(SHARED_VIEW_BOX, CARD_EYE_SIZE);

/** Seed order — festival first, then the three gifts. */
const SEED_ORDER = ["seed-meyavatar-festival", "seed-gift-corrie", "seed-gift-christa", "seed-gift-wendy"];

/** One shelf entry — parameterized recipes group their instances as variants. */
interface ManifestListEntry {
  key: string;
  recipeId: string;
  representative: MeyManifestationRow;
  variants: MeyManifestationRow[];
}

/** Depth of every node from the graph roots (cycle-safe breadth-first). */
function graphDepths(
  nodes: Array<{ id: string }>,
  edges: Array<{ from: string; to: string }>,
): Map<string, number> {
  const targets = new Set(edges.map((edge) => edge.to));
  const depths = new Map<string, number>();
  const queue = nodes.filter((n) => !targets.has(n.id)).map((n) => ({ id: n.id, depth: 0 }));
  while (queue.length > 0) {
    const { id, depth } = queue.shift()!;
    if (depths.has(id)) continue;
    depths.set(id, depth);
    for (const edge of edges) {
      if (edge.from === id) queue.push({ id: edge.to, depth: depth + 1 });
    }
  }
  return depths;
}

export default function ManifestStage() {
  const rows = useMeyStoreRows(meyManifestationsStore);
  const manifestations = useMemo(() => {
    if (!rows) return [];
    const rank = (id: string) => {
      const index = SEED_ORDER.indexOf(id);
      return index === -1 ? SEED_ORDER.length : index;
    };
    return [...rows].sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
  }, [rows]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [attemptNote, setAttemptNote] = useState("");
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");
  const graphScrollRef = useRef<HTMLDivElement>(null);

  const selected = manifestations.find((m) => m.id === selectedId) ?? manifestations[0] ?? null;
  const recipe = selected ? getMeyManifestRecipe(selected.recipeId) : null;

  // Parameterized recipes (e.g. Christmas Gift) are one shelf entry whose
  // instances surface as variants in the detail; other rows stand alone.
  const listEntries = useMemo(() => {
    const entries: ManifestListEntry[] = [];
    const byRecipe = new Map<string, ManifestListEntry>();
    for (const row of manifestations) {
      const rowRecipe = getMeyManifestRecipe(row.recipeId);
      if (!rowRecipe || rowRecipe.paramFields.length === 0) {
        entries.push({ key: row.id, recipeId: row.recipeId, representative: row, variants: [row] });
        continue;
      }
      const grouped = byRecipe.get(row.recipeId);
      if (grouped) {
        grouped.variants.push(row);
      } else {
        const entry: ManifestListEntry = {
          key: row.recipeId,
          recipeId: row.recipeId,
          representative: row,
          variants: [row],
        };
        byRecipe.set(row.recipeId, entry);
        entries.push(entry);
      }
    }
    return entries;
  }, [manifestations]);

  const selectedVariants =
    listEntries.find((entry) => entry.recipeId === selected?.recipeId)?.variants ?? [];

  useEffect(() => {
    if (!selectedId && manifestations[0]) setSelectedId(manifestations[0].id);
  }, [manifestations, selectedId]);

  // The graph is wider than a phone pane: start panned to the middle
  // so the root (the graph's centre) is centred on screen.
  useEffect(() => {
    const el = graphScrollRef.current;
    if (el) el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
  }, [selected?.id, mobileView]);

  // Param drafts — re-seeded whenever the selected manifestation changes.
  const [recipientDraft, setRecipientDraft] = useState("");
  const [giftDraft, setGiftDraft] = useState("");
  useEffect(() => {
    if (!selected) return;
    setRecipientDraft(selected.params.recipient ?? "");
    setGiftDraft(selected.params.gift ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  const visibleNodes: MeyManifestNode[] = selected?.nodes ?? [];
  const visibleEdges = selected?.edges ?? [];
  const attemptNode = visibleNodes.find((n) => n.id === attemptId) ?? null;
  const nodeById = new Map(visibleNodes.map((n) => [n.id, n]));
  const stateOf = (id: string) =>
    selected ? manifestNodeState(selected.nodes, selected.edges, id) : "locked";

  const [tab, setTab] = useState<"completable" | "locked" | "done">("completable");
  const depths = graphDepths(visibleNodes, visibleEdges);
  const completable = visibleNodes.filter((n) => stateOf(n.id) === "available");
  const locked = visibleNodes
    .filter((n) => stateOf(n.id) === "locked")
    .sort((a, b) => (depths.get(b.id) ?? 0) - (depths.get(a.id) ?? 0));
  const done = visibleNodes.filter(
    (n) => stateOf(n.id) === "completed" || stateOf(n.id) === "mystery",
  );

  const TABS = [
    { value: "completable" as const, label: "Completable", icon: "bolt" as const, count: completable.length, empty: "Nothing completable right now." },
    { value: "locked" as const, label: "Locked", icon: "lock" as const, count: locked.length, empty: "Nothing locked." },
    { value: "done" as const, label: "Done", icon: "check" as const, count: done.length, empty: "Nothing done yet." },
  ];

  async function completeAttempt() {
    if (!attemptNode || !selected) return;
    await completeMeyManifestNode(selected.id, attemptNode.id);
    setAttemptId(null);
  }

  async function toggleMystery(id: string) {
    if (!selected) return;
    await toggleMeyManifestMystery(selected.id, id);
  }

  async function saveParams() {
    if (!selected) return;
    await setMeyManifestationParams(selected.id, {
      recipient: recipientDraft.trim(),
      gift: giftDraft.trim(),
    });
  }

  const paramsDirty =
    selected != null &&
    ((selected.params.recipient ?? "") !== recipientDraft.trim() ||
      (selected.params.gift ?? "") !== giftDraft.trim());

  /** A completable/done card: X toggles mystery, arrow opens the attempt dialog. */
  function nodeCard(n: MeyManifestNode) {
    const state = stateOf(n.id);
    const finished = state === "completed" || state === "mystery";
    return (
      <MeyActionCard
        key={n.id}
        element="sun"
        title={n.label}
        data-completable-card
        data-node-id={n.id}
        actions={
          <>
            <MeyActionButton
              element="sun"
              color="cross"
              icon="x"
              label={
                state === "mystery" ? `Mark ${n.label} available` : `Mark ${n.label} as mystery`
              }
              size="sm"
              disabled={state === "completed"}
              onClick={() => void toggleMystery(n.id)}
            />
            <MeyActionButton
              element="sun"
              color="sun"
              icon="arrowRight"
              label={`Attempt ${n.label}`}
              size="sm"
              disabled={finished}
              onClick={() => {
                setAttemptId(n.id);
                setAttemptNote("");
              }}
            />
          </>
        }
      />
    );
  }

  return (
    <>
    <MeyMasterDetailLayout
      style={HEIGHT_STYLE}
      className="manifest-stage"
      listLabel="Manifestations"
      detailLabel="Manifestation detail"
      mobileView={mobileView}
      list={
        <div className="grid gap-4">
          {rows === null ? (
            <p className="av-body m-0">Loading manifestations…</p>
          ) : manifestations.length === 0 ? (
            <p className="av-body m-0">No manifestations yet.</p>
          ) : (
            listEntries.map((entry) => {
              const row = entry.representative;
              const rowRecipe = getMeyManifestRecipe(entry.recipeId);
              const eye = (rowRecipe?.eye ?? row.eye) as MeyGatewayElement;
              const isVariantGroup = !!rowRecipe && rowRecipe.paramFields.length > 0;
              const isSelected = isVariantGroup
                ? selected?.recipeId === entry.recipeId
                : selected?.id === row.id;
              return (
                <MeyActionCard
                  key={entry.key}
                  element="sun"
                  selected={isSelected}
                  onSelect={() => {
                    if (!(isVariantGroup && selected?.recipeId === entry.recipeId)) {
                      setSelectedId(row.id);
                    }
                    setMobileView("detail");
                  }}
                  eye={
                    <span style={{ width: CARD_FRAME_WIDTH }} className="block shrink-0">
                      <MeyEye element={eye} fluid crop centerPupil label={GATEWAY_TAGS[eye]} />
                    </span>
                  }
                  kicker={
                    isVariantGroup
                      ? `Recipe · ${entry.variants.length} variants`
                      : (rowRecipe?.kicker ?? "Manifestation")
                  }
                  title={isVariantGroup ? (rowRecipe?.name ?? row.name) : row.name}
                  data-manifest-card
                  data-manifest-id={entry.key}
                  data-manifest-recipe-id={entry.recipeId}
                />
              );
            })
          )}
        </div>
      }
      detail={
        selected ? (
          <div className="grid gap-2">
            {recipe && recipe.paramFields.length > 0 ? (
              <div className="grid gap-2" data-manifest-variants>
                <p className="av-kicker-tight m-0">Variant</p>
                <div className="flex flex-wrap gap-2">
                  {selectedVariants.map((variant, index) => (
                    <MeyActionButton
                      key={variant.id}
                      element="sun"
                      color={variant.id === selected.id ? "sun" : "air"}
                      icon={variant.id === selected.id ? "check" : "arrowRight"}
                      text={variant.params.recipient?.trim() || `Variant ${index + 1}`}
                      label={`Show variant ${variant.params.recipient?.trim() || index + 1}`}
                      size="sm"
                      onClick={() => {
                        setSelectedId(variant.id);
                        setAttemptId(null);
                      }}
                      data-manifest-variant
                      data-manifest-id={variant.id}
                    />
                  ))}
                </div>
              </div>
            ) : null}
            {recipe && recipe.paramFields.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <p className="av-kicker-tight m-0 sm:col-span-full">Parameters</p>
                <div className="grid gap-1.5">
                  <MeyLabel element="sun" htmlFor="manifest-param-recipient">
                    Recipient
                  </MeyLabel>
                  <MeyInput
                    id="manifest-param-recipient"
                    value={recipientDraft}
                    onChange={(e) => setRecipientDraft(e.target.value)}
                    placeholder="Who is it for?"
                  />
                </div>
                <div className="grid gap-1.5">
                  <MeyLabel element="sun" htmlFor="manifest-param-gift">
                    Gift
                  </MeyLabel>
                  <MeyInput
                    id="manifest-param-gift"
                    value={giftDraft}
                    onChange={(e) => setGiftDraft(e.target.value)}
                    placeholder="What are you making?"
                  />
                </div>
                <MeyActionButton
                  element="sun"
                  color="sun"
                  icon="check"
                  label="Save gift details"
                  text="Save"
                  size="sm"
                  disabled={!paramsDirty}
                  onClick={() => void saveParams()}
                />
              </div>
            ) : null}
            <div
              ref={graphScrollRef}
              className="manifest-graph-display relative h-[21rem] overflow-auto rounded-lg border-2 border-black"
              data-manifest-graph
              role="img"
              aria-label={selected.name}
            >
              {/* Fixed-size inner graph: identical at every width,
                  panned (scrolled) where the pane is narrower. */}
              <div className="relative h-full min-w-[790px]">
              <svg
                className="absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {visibleEdges.map((edge) => {
                  const a = nodeById.get(edge.from);
                  const b = nodeById.get(edge.to);
                  if (!a || !b) return null;
                  return (
                    <line
                      key={`${edge.from}-${edge.to}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      vectorEffect="non-scaling-stroke"
                      className="manifest-graph-display__edge"
                    />
                  );
                })}
              </svg>
              {visibleNodes.map((n) => (
                <div
                  key={n.id}
                  style={{ left: `${n.x}%`, top: `${n.y}%`, width: `${n.widthPct}%` }}
                  className={[
                    "manifest-graph-display__node",
                    stateOf(n.id) === "locked"
                      ? "manifest-graph-display__node--locked"
                      : stateOf(n.id) === "mystery"
                        ? "manifest-graph-display__node--mystery"
                        : stateOf(n.id) === "completed"
                          ? "manifest-graph-display__node--completed"
                          : "manifest-graph-display__node--completable",
                  ].join(" ")}
                >
                  {n.eye ? (
                    <span className="manifest-graph-display__eye" aria-hidden="true">
                      <MeyEye element={n.eye as MeyGatewayElement} fluid crop centerPupil label="" />
                    </span>
                  ) : null}
                  <span>{n.label}</span>
                </div>
              ))}
              </div>
            </div>

            <MeyTabs
              value={tab}
              onValueChange={(v) => setTab(v as typeof tab)}
              className="manifest-tabs grid justify-items-center gap-3"
              data-manifest-tabs
            >
              <MeyTabsList className="max-w-full">
                {TABS.map((t) => (
                  <MeyTabsTrigger
                    key={t.value}
                    value={t.value}
                    aria-label={`${t.label}, ${t.count}`}
                    title={`${t.label}, ${t.count}`}
                  >
                    <MeyTabLabel
                      value={t.value}
                      icon={<GameIcon name={t.icon} size={15} />}
                      label={t.label}
                      badge={t.count}
                    />
                  </MeyTabsTrigger>
                ))}
              </MeyTabsList>

              <MeyTabsContent value="completable" className="w-full justify-self-stretch" data-manifest-completable>
                <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
                {completable.length === 0 ? (
                  <p className="av-body m-0">Nothing completable right now.</p>
                ) : (
                  completable.map(nodeCard)
                )}
                </div>
              </MeyTabsContent>

              <MeyTabsContent value="locked" className="w-full justify-self-stretch" data-manifest-locked>
                <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
                {locked.length === 0 ? (
                  <p className="av-body m-0">Nothing locked.</p>
                ) : (
                  locked.map((n) => (
                    <MeyActionCard
                      key={n.id}
                      element="sun"
                      title={n.label}
                      aria-disabled
                      className="opacity-55"
                      data-locked-card
                      data-node-id={n.id}
                      actions={
                        <>
                          <MeyActionButton
                            element="sun"
                            color="cross"
                            icon="x"
                            label={`Mark ${n.label} as mystery`}
                            size="sm"
                            disabled
                          />
                          <MeyActionButton
                            element="sun"
                            color="sun"
                            icon="arrowRight"
                            label={`Attempt ${n.label}`}
                            size="sm"
                            disabled
                          />
                        </>
                      }
                    />
                  ))
                )}
                </div>
              </MeyTabsContent>

              <MeyTabsContent value="done" className="w-full justify-self-stretch" data-manifest-done>
                <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
                {done.length === 0 ? (
                  <p className="av-body m-0">Nothing done yet.</p>
                ) : (
                  done.map(nodeCard)
                )}
                </div>
              </MeyTabsContent>
            </MeyTabs>
          </div>
        ) : (
          <></>
        )
      }
    />

      {/* Attempt record — the attempt button's dialog: you tried to
          finish it, but didn't. Placeholder copy while the look settles. */}
      <MeyDialog
        element="sun"
        open={attemptNode !== null}
        onClose={() => setAttemptId(null)}
        label={attemptNode ? `Attempt — ${attemptNode.label}` : "Attempt"}
        size="sm"
      >
        {attemptNode ? (
          <div className="grid gap-4">
            <p className="av-h3 m-0">Attempt — {attemptNode.label}</p>
            <div className="grid gap-1.5">
              <MeyLabel element="sun" htmlFor="manifest-attempt-note">
                Note
              </MeyLabel>
              <MeyTextarea
                id="manifest-attempt-note"
                value={attemptNote}
                onChange={(e) => setAttemptNote(e.target.value)}
                rows={4}
                placeholder="Write your attempt…"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <MeyActionButton
                element="sun"
                color="sun"
                icon="arrowRight"
                label="Attempt"
                text="Attempt"
                onClick={() => setAttemptId(null)}
              />
              <MeyActionButton
                element="sun"
                color="air"
                icon="check"
                label="Complete"
                text="Complete"
                onClick={() => void completeAttempt()}
              />
            </div>
          </div>
        ) : null}
      </MeyDialog>
    </>
  );
}
