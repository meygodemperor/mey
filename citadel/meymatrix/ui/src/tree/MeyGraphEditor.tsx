/**
 * MeyGraphEditor — a drawable canvas of comic graph blocks.
 *
 * Controlled/uncontrolled `{ nodes, edges }` value with live `onChange`
 * on every mutation (the caller persists — local now, synced later;
 * there is no save button). Every block carries an eye, a title, and a
 * description, in one of three border kinds: completed (solid),
 * upcoming (dashed), mystery (dotted, "?" until it has content).
 *
 * Interactions: the bottom palette buttons (styled like their blocks)
 * open the create dialog (title / description / eye / kind); clicking a
 * placed card selects it with a wobble and a floating menu above it
 * (Link, Edit, Duplicate, Kind, Delete — visible only when selected);
 * holding a card (~400ms) drags it around the canvas; Link arms a
 * source card and the next card clicked draws the (undirected) edge.
 * Edit reopens the same dialog prefilled. Keyboard: arrows nudge the
 * selected card, Delete removes it.
 */
"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "../cn";
import { GATEWAY_ORDER, type MeyGatewayElement } from "../gateway/elements";
import { MeyEye } from "../eye/MeyEye";
import { MeyDialog } from "../components/MeyDialog";
import { MeyLabel } from "../controls/MeyLabel";
import { MeyButton } from "../components/MeyButton";
import { MeyInput } from "../controls/MeyInput";
import { MeyFABSection } from "../fabs/MeyFABSection";
import { MeyIcon } from "../icons/MeyIcon";
import { MeyAxialCarousel } from "../carousel/MeyAxialCarousel";
import "./mey-graph-editor.css";

export type MeyGraphEditorKind = "completed" | "upcoming" | "mystery";

export interface MeyGraphEditorNode {
  id: string;
  kind: MeyGraphEditorKind;
  /** Card title, under the eye. */
  label: string;
  /** The card's eye. */
  eye?: MeyGatewayElement;
  /** Card description under the title. */
  description?: string;
  /** Center position within the canvas, percentages. */
  x: number;
  y: number;
  /** Block width as a percentage of the canvas width. Default 28. */
  widthPct?: number;
}

export interface MeyGraphEditorEdge {
  from: string;
  to: string;
  /** Link type — same three voices as cards. Default "completed" (solid). */
  kind?: MeyGraphEditorKind;
}

function edgeKeyOf(edge: MeyGraphEditorEdge): string {
  return edge.from < edge.to ? `${edge.from}|${edge.to}` : `${edge.to}|${edge.from}`;
}

function edgeStrokeDash(kind: MeyGraphEditorKind | undefined): string | undefined {
  if (kind === "upcoming") return "6 4";
  if (kind === "mystery") return "0.1 4";
  return undefined;
}

export interface MeyGraphEditorValue {
  nodes: MeyGraphEditorNode[];
  edges: MeyGraphEditorEdge[];
}

export interface MeyGraphEditorProps {
  /** Controlled graph value. */
  value?: MeyGraphEditorValue;
  /** Uncontrolled initial graph value. */
  defaultValue?: MeyGraphEditorValue;
  /** Fired live on every mutation (create, edit, drag end, link, delete…). */
  onChange?: (value: MeyGraphEditorValue) => void;
  /** Eye new cards start with. Default "sun". */
  defaultEye?: MeyGatewayElement;
  /** Show the bottom create palette. Default true. */
  showPalette?: boolean;
  /** Accessible name for the canvas. */
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

const KIND_LABELS: Record<MeyGraphEditorKind, string> = {
  completed: "Completed",
  upcoming: "Upcoming",
  mystery: "Mystery",
};

const BLOCK_SLOTS = [
  { x: 24, y: 32 },
  { x: 52, y: 58 },
  { x: 76, y: 34 },
  { x: 38, y: 72 },
  { x: 68, y: 76 },
];

const NEXT_KIND: Record<MeyGraphEditorKind, MeyGraphEditorKind> = {
  completed: "upcoming",
  upcoming: "mystery",
  mystery: "completed",
};

const EMPTY: MeyGraphEditorValue = { nodes: [], edges: [] };

type DialogState =
  | { mode: "create"; kind: MeyGraphEditorKind }
  | { mode: "edit"; nodeId: string }
  | null;

interface DragSession {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  activated: boolean;
  timer: ReturnType<typeof setTimeout> | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** MeyGraphEditor — the drawable block canvas. */
export function MeyGraphEditor({
  value,
  defaultValue = EMPTY,
  onChange,
  defaultEye = "sun",
  showPalette = true,
  label,
  className,
  style,
  cssVars,
}: MeyGraphEditorProps) {
  const [internal, setInternal] = useState<MeyGraphEditorValue>(defaultValue);
  const graph = value !== undefined ? value : internal;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedEdgeKey, setSelectedEdgeKey] = useState<string | null>(null);
  const [pendingLink, setPendingLink] = useState<{ from: string; to: string } | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const panStateRef = useRef(pan);
  panStateRef.current = pan;
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ startDist: number; startZoom: number; midX: number; midY: number } | null>(null);

  // Zoom about a canvas point (wheel cursor / pinch midpoint), clamped.
  function applyZoom(nextZoom: number, centerX: number, centerY: number) {
    const clamped = Math.min(2.5, Math.max(0.5, nextZoom));
    const prevZoom = zoomRef.current;
    if (clamped === prevZoom) return;
    const prevPan = panStateRef.current;
    const worldX = (centerX - prevPan.x) / prevZoom;
    const worldY = (centerY - prevPan.y) / prevZoom;
    zoomRef.current = clamped;
    setZoom(clamped);
    setPan({ x: centerX - worldX * clamped, y: centerY - worldY * clamped });
  }

  // Wheel zoom (non-passive so the page never zooms/scrolls instead).
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const rect = (el as HTMLDivElement).getBoundingClientRect();
      applyZoom(
        zoomRef.current * Math.exp(-event.deltaY * 0.001),
        event.clientX - rect.left,
        event.clientY - rect.top,
      );
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);
  const [linkFromId, setLinkFromId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [wobbleKey, setWobbleKey] = useState(0);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDescription, setDraftDescription] = useState("");
  const [draftEye, setDraftEye] = useState<MeyGatewayElement>(defaultEye);
  const [draftKind, setDraftKind] = useState<MeyGraphEditorKind>("completed");
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const panRef = useRef<{ pointerId: number; startX: number; startY: number; origX: number; origY: number } | null>(null);

  function updateGraph(next: MeyGraphEditorValue) {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  }

  function setNodes(nodes: MeyGraphEditorNode[]) {
    updateGraph({ nodes, edges: graph.edges });
  }

  function openCreate(kind: MeyGraphEditorKind) {
    setDraftKind(kind);
    setDraftTitle("");
    setDraftDescription("");
    setDraftEye(defaultEye);
    setDialog({ mode: "create", kind });
  }

  function openEdit(node: MeyGraphEditorNode) {
    setDraftKind(node.kind);
    setDraftTitle(node.label);
    setDraftDescription(node.description ?? "");
    setDraftEye(node.eye ?? defaultEye);
    setDialog({ mode: "edit", nodeId: node.id });
  }

  function saveDialog() {
    if (!dialog) return;
    const title = draftTitle.trim() || KIND_LABELS[draftKind];
    if (dialog.mode === "create") {
      const slot = BLOCK_SLOTS[graph.nodes.length % BLOCK_SLOTS.length];
      const node: MeyGraphEditorNode = {
        id: `node-${Date.now()}-${graph.nodes.length}`,
        kind: draftKind,
        label: title,
        eye: draftEye,
        description: draftDescription.trim() || undefined,
        x: slot.x,
        y: slot.y,
        widthPct: 30,
      };
      updateGraph({ nodes: [...graph.nodes, node], edges: graph.edges });
      setSelectedId(node.id);
      setWobbleKey((k) => k + 1);
    } else {
      setNodes(
        graph.nodes.map((n) =>
          n.id === dialog.nodeId
            ? { ...n, kind: draftKind, label: title, eye: draftEye, description: draftDescription.trim() || undefined }
            : n,
        ),
      );
    }
    setDialog(null);
  }

  function removeNode(id: string) {
    updateGraph({
      nodes: graph.nodes.filter((n) => n.id !== id),
      edges: graph.edges.filter((e) => e.from !== id && e.to !== id),
    });
    if (selectedId === id) setSelectedId(null);
    if (linkFromId === id) setLinkFromId(null);
  }

  function duplicateNode(node: MeyGraphEditorNode) {
    const copy: MeyGraphEditorNode = {
      ...node,
      id: `${node.id}-copy-${graph.nodes.length}`,
      x: clamp(node.x + 6, 8, 92),
      y: clamp(node.y + 6, 10, 90),
    };
    setNodes([...graph.nodes, copy]);
    setSelectedId(copy.id);
    setWobbleKey((k) => k + 1);
  }

  function cycleKind(node: MeyGraphEditorNode) {
    setNodes(graph.nodes.map((n) => (n.id === node.id ? { ...n, kind: NEXT_KIND[n.kind] } : n)));
  }

  function createPendingLink(kind: MeyGraphEditorKind) {
    if (!pendingLink) return;
    const exists = graph.edges.some((e) => edgeKeyOf(e) === edgeKeyOf({ from: pendingLink.from, to: pendingLink.to }));
    if (!exists) {
      const edge: MeyGraphEditorEdge = { from: pendingLink.from, to: pendingLink.to, kind };
      updateGraph({ nodes: graph.nodes, edges: [...graph.edges, edge] });
      setSelectedEdgeKey(edgeKeyOf(edge));
    }
    setPendingLink(null);
  }

  function cycleEdgeKind(key: string) {
    updateGraph({
      nodes: graph.nodes,
      edges: graph.edges.map((e) =>
        edgeKeyOf(e) === key ? { ...e, kind: NEXT_KIND[e.kind ?? "completed"] } : e,
      ),
    });
  }

  function removeEdge(key: string) {
    updateGraph({
      nodes: graph.nodes,
      edges: graph.edges.filter((e) => edgeKeyOf(e) !== key),
    });
    setSelectedEdgeKey(null);
  }

  function handleNodeClick(node: MeyGraphEditorNode) {
    setSelectedEdgeKey(null);
    if (linkFromId && linkFromId !== node.id) {
      setPendingLink({ from: linkFromId, to: node.id });
      setLinkFromId(null);
      setSelectedId(node.id);
      setWobbleKey((k) => k + 1);
      return;
    }
    if (linkFromId === node.id) {
      setLinkFromId(null);
      return;
    }
    setSelectedId(node.id);
    setWobbleKey((k) => k + 1);
  }

  function nodeHandlers(node: MeyGraphEditorNode) {
    return {
      onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => {
        if (dialog) return;
        if ((event.target as HTMLElement).closest("[data-node-ui]")) return;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Synthetic/inactive pointer — move/up still arrive via bubbling.
        }
        const session: DragSession = {
          id: node.id,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          origX: node.x,
          origY: node.y,
          activated: false,
          timer: setTimeout(() => {
            if (dragRef.current === session) {
              session.activated = true;
              setDragId(node.id);
              setSelectedId(node.id);
            }
          }, 400),
        };
        dragRef.current = session;
      },
      onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => {
        const session = dragRef.current;
        if (!session || session.id !== node.id || session.pointerId !== event.pointerId) return;
        const dx = event.clientX - session.startX;
        const dy = event.clientY - session.startY;
        // Drag activates on a clear move (14px) or after the 400ms hold —
        // jitter under the threshold still counts as a click on release.
        if (!session.activated && Math.hypot(dx, dy) > 14) {
          session.activated = true;
          if (session.timer) clearTimeout(session.timer);
          setDragId(node.id);
          setSelectedId(node.id);
        }
        if ((session.activated || dragId === node.id) && canvasRef.current) {
          const rect = canvasRef.current.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;
          const x = clamp(session.origX + (dx / rect.width) * 100 * (1 / zoomRef.current), 8, 92);
          const y = clamp(session.origY + (dy / rect.height) * 100 * (1 / zoomRef.current), 4, 82);
          setNodes(graph.nodes.map((n) => (n.id === node.id ? { ...n, x, y } : n)));
        }
      },
      onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => {
        const session = dragRef.current;
        if (!session || session.id !== node.id) return;
        if (session.timer) clearTimeout(session.timer);
        dragRef.current = null;
        const dist = Math.hypot(event.clientX - session.startX, event.clientY - session.startY);
        if (session.activated || dragId === node.id) {
          setDragId(null);
          return;
        }
        if (dist <= 14) handleNodeClick(node);
      },
      onPointerCancel: () => {
        const session = dragRef.current;
        if (session?.id === node.id) {
          if (session.timer) clearTimeout(session.timer);
          dragRef.current = null;
          setDragId(null);
        }
      },
    };
  }

  // Selected-card actions are floating action buttons above the bottom
  // nav (MeyFABSection at the root below) — Link, Edit, Duplicate, Kind,
  // Delete. Nothing renders above the card itself.

  // Keyboard: arrows nudge the selected card.
  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (dialog || !selectedId) return;
      const t = event.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        removeNode(selectedId);
        return;
      }
      const step = event.shiftKey ? 4 : 1;
      const delta =
        event.key === "ArrowLeft"
          ? { x: -step, y: 0 }
          : event.key === "ArrowRight"
            ? { x: step, y: 0 }
            : event.key === "ArrowUp"
              ? { x: 0, y: -step }
              : event.key === "ArrowDown"
                ? { x: 0, y: step }
                : null;
      if (!delta) return;
      event.preventDefault();
      setNodes(
        graph.nodes.map((n) =>
          n.id === selectedId
            ? { ...n, x: clamp(n.x + delta.x, 8, 92), y: clamp(n.y + delta.y, 4, 82) }
            : n,
        ),
      );
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // removeNode/setNodes read the resolved graph through closures;
    // re-subscribing on selection/dialog changes keeps them fresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, dialog, graph]);

  const byId = new Map(graph.nodes.map((n) => [n.id, n]));

  return (
    <div
      ref={canvasRef}
      data-mey-graph-editor
      role="group"
      aria-label={label ?? "Graph editor"}
      className={cn("mey-graph-editor", className)}
      style={{ ...cssVars, ...style }}
      onPointerDown={(event) => {
        if (dialog) return;
        pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (pointersRef.current.size === 2) {
          // Second finger: pinch takes over — cancel any node drag/pan.
          if (dragRef.current?.timer) clearTimeout(dragRef.current.timer);
          dragRef.current = null;
          setDragId(null);
          panRef.current = null;
          const pts = Array.from(pointersRef.current.values());
          const rect = canvasRef.current?.getBoundingClientRect();
          pinchRef.current = {
            startDist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1,
            startZoom: zoomRef.current,
            midX: rect ? (pts[0].x + pts[1].x) / 2 - rect.left : 0,
            midY: rect ? (pts[0].y + pts[1].y) / 2 - rect.top : 0,
          };
          return;
        }
        if ((event.target as HTMLElement).closest("[data-graph-node], [data-node-ui]")) return;
        setSelectedId(null);
        setSelectedEdgeKey(null);
        setLinkFromId(null);
        setPendingLink(null);
        // Empty-canvas drag pans the graph layer around.
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Synthetic/inactive pointer — move/up still arrive via bubbling.
        }
        panRef.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          origX: pan.x,
          origY: pan.y,
        };
      }}
      onPointerMove={(event) => {
        if (pointersRef.current.has(event.pointerId)) {
          pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        }
        if (pinchRef.current && pointersRef.current.size === 2 && canvasRef.current) {
          const pts = Array.from(pointersRef.current.values());
          const rect = canvasRef.current.getBoundingClientRect();
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
          applyZoom(
            pinchRef.current.startZoom * (dist / pinchRef.current.startDist),
            (pts[0].x + pts[1].x) / 2 - rect.left,
            (pts[0].y + pts[1].y) / 2 - rect.top,
          );
          return;
        }
        const session = panRef.current;
        if (!session || session.pointerId !== event.pointerId) return;
        setPan({
          x: session.origX + (event.clientX - session.startX),
          y: session.origY + (event.clientY - session.startY),
        });
      }}
      onPointerUp={(event) => {
        pointersRef.current.delete(event.pointerId);
        if (pointersRef.current.size < 2) pinchRef.current = null;
        if (panRef.current?.pointerId === event.pointerId) panRef.current = null;
      }}
      onPointerCancel={(event) => {
        pointersRef.current.delete(event.pointerId);
        if (pointersRef.current.size < 2) pinchRef.current = null;
        if (panRef.current?.pointerId === event.pointerId) panRef.current = null;
      }}
    >
      <div
        className="mey-graph-editor__layer"
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
      >
      <svg
        className="mey-graph-editor__edges"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {graph.edges.map((edge, i) => {
          const a = byId.get(edge.from);
          const b = byId.get(edge.to);
          if (!a || !b) return null;
          const key = edgeKeyOf(edge);
          const kind = edge.kind ?? "completed";
          const isSelected = selectedEdgeKey === key;
          return (
            <g
              key={`${edge.from}-${edge.to}-${i}`}
              className={isSelected ? "mey-graph-editor__edge--selected" : undefined}
            >
              <line
                x1={a.x}
                y1={a.y + 6}
                x2={b.x}
                y2={b.y + 6}
                stroke="transparent"
                strokeWidth="14"
                vectorEffect="non-scaling-stroke"
                style={{ pointerEvents: "stroke", cursor: "pointer" }}
                onClick={() => {
                  setSelectedEdgeKey(key);
                  setSelectedId(null);
                  setLinkFromId(null);
                  setPendingLink(null);
                }}
              />
              <line
                x1={a.x}
                y1={a.y + 6}
                x2={b.x}
                y2={b.y + 6}
                stroke={isSelected ? "var(--mey-graph-editor-accent, #ff4400)" : "var(--mey-graph-editor-ink, #1a0b0b)"}
                strokeWidth={isSelected ? 3.5 : 2}
                strokeDasharray={edgeStrokeDash(kind)}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                style={{ pointerEvents: "none" }}
              />
            </g>
          );
        })}
      </svg>

      {graph.nodes.map((node) => {
        const selected = selectedId === node.id;
        const dragging = dragId === node.id;
        const borderMod =
          node.kind === "upcoming"
            ? "mey-graph-editor__block--upcoming"
            : node.kind === "mystery"
              ? "mey-graph-editor__block--mystery"
              : undefined;
        return (
          <div
            key={node.id}
            data-graph-node={node.id}
            className="mey-graph-editor__node"
            style={{
              left: `${node.x}%`,
              top: `${node.y}%`,
              width: `${node.widthPct ?? 28}%`,
              zIndex: dragging ? 30 : selected ? 20 : 10,
            }}
            {...nodeHandlers(node)}
          >
            <div
              className={cn(
                "mey-graph-editor__block",
                borderMod,
                selected ? "mey-graph-editor__block--selected" : undefined,
                dragging ? "mey-graph-editor__block--dragging" : undefined,
              )}
            >
              <div
                key={selected ? wobbleKey : 0}
                className="mey-graph-editor__block-inner"
              >
                {node.eye ? (
                  <span className="mey-graph-editor__eye" aria-hidden="true">
                    <MeyEye element={node.eye} fluid crop centerPupil label="" />
                  </span>
                ) : null}
                <p className="mey-graph-editor__title">{node.label}</p>
                {selected && node.description ? (
                  <p className="mey-graph-editor__description">{node.description}</p>
                ) : null}
                {selected && !node.description && node.kind !== "mystery" ? (
                  <p className="mey-graph-editor__description mey-graph-editor__description--empty">
                    No description yet
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
      </div>

      {selectedId && !selectedEdgeKey && !dragId && !linkFromId && byId.has(selectedId) ? (
        <div data-node-ui>
          <MeyFABSection
            element="sun"
            items={[
              {
                id: "link",
                label: "Link",
                icon: "swap",
                color: "sun",
                onClick: () => setLinkFromId(selectedId),
              },
              {
                id: "edit",
                label: "Edit",
                icon: "pencil",
                color: "sun",
                onClick: () => {
                  const node = byId.get(selectedId);
                  if (node) openEdit(node);
                },
              },
              {
                id: "duplicate",
                label: "Duplicate",
                icon: "plus",
                color: "sun",
                onClick: () => {
                  const node = byId.get(selectedId);
                  if (node) duplicateNode(node);
                },
              },
              {
                id: "kind",
                label: "Kind",
                icon: "arrowUp",
                color: "sun",
                onClick: () => {
                  const node = byId.get(selectedId);
                  if (node) cycleKind(node);
                },
              },
              {
                id: "delete",
                label: "Delete",
                icon: "x",
                color: "cross",
                onClick: () => removeNode(selectedId),
              },
            ]}
          />
        </div>
      ) : null}

      {pendingLink
        ? (() => {
            const a = byId.get(pendingLink.from);
            const b = byId.get(pendingLink.to);
            if (!a || !b) return null;
            return (
              <div
                data-node-ui
                className="mey-graph-editor__link-popup"
                style={{
                  left: `clamp(9rem, ${((a.x + b.x) / 2).toFixed(2)}%, calc(100% - 9rem))`,
                  top: `${((a.y + b.y) / 2).toFixed(2)}%`,
                }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                {(Object.keys(KIND_LABELS) as MeyGraphEditorKind[]).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => createPendingLink(kind)}
                    className={cn(
                      "mey-graph-editor__link-type-btn",
                      kind === "upcoming" ? "mey-graph-editor__link-type-btn--upcoming" : undefined,
                      kind === "mystery" ? "mey-graph-editor__link-type-btn--mystery" : undefined,
                    )}
                  >
                    {KIND_LABELS[kind]}
                  </button>
                ))}
              </div>
            );
          })()
        : null}

      {selectedEdgeKey && !linkFromId && graph.edges.some((e) => edgeKeyOf(e) === selectedEdgeKey) ? (
        <div data-node-ui>
          <MeyFABSection
            element="sun"
            items={[
              {
                id: "kind",
                label: "Kind",
                icon: "swap",
                color: "sun",
                onClick: () => cycleEdgeKind(selectedEdgeKey),
              },
              {
                id: "delete",
                label: "Delete",
                icon: "x",
                color: "cross",
                onClick: () => removeEdge(selectedEdgeKey),
              },
            ]}
          />
        </div>
      ) : null}

      {linkFromId ? (
        <div data-node-ui className="mey-graph-editor__link-hint">
          <span>Tap a card to link</span>
          <button
            type="button"
            className="mey-graph-editor__link-cancel"
            onClick={() => setLinkFromId(null)}
          >
            Cancel
          </button>
        </div>
      ) : null}

      {showPalette ? (
        <div className="mey-graph-editor__palette" data-node-ui>
          <button
            type="button"
            className="mey-graph-editor__palette-btn"
            aria-label="Add completed block"
            onClick={() => openCreate("completed")}
          >
            <MeyIcon name="check" size={16} /> Completed
          </button>
          <button
            type="button"
            className="mey-graph-editor__palette-btn mey-graph-editor__palette-btn--upcoming"
            aria-label="Add upcoming block"
            onClick={() => openCreate("upcoming")}
          >
            <MeyIcon name="sunrise" size={16} /> Upcoming
          </button>
          <button
            type="button"
            className="mey-graph-editor__palette-btn mey-graph-editor__palette-btn--mystery"
            aria-label="Add mystery block"
            onClick={() => openCreate("mystery")}
          >
            <span aria-hidden="true" style={{ fontWeight: 700, lineHeight: 1 }}>
              ?
            </span>{" "}
            Mystery
          </button>
        </div>
      ) : null}

      <MeyDialog
        element="sun"
        open={dialog !== null}
        onClose={() => setDialog(null)}
        label={dialog?.mode === "edit" ? "Edit card" : "New card"}
        size="md"
      >
        <div style={{ display: "grid", gap: "0.625rem" }}>
          <p className="mey-graph-editor__dialog-title">{KIND_LABELS[draftKind]}</p>

          <div className="mey-graph-editor__field">
            <MeyLabel element="sun">Eye</MeyLabel>
            <MeyAxialCarousel
              origin="gateway"
              value={Math.max(0, GATEWAY_ORDER.indexOf(draftEye))}
              onChange={(i) => {
                const eye = GATEWAY_ORDER[i];
                if (eye) setDraftEye(eye);
              }}
              label="Card eye"
            />
          </div>

          <div className="mey-graph-editor__field">
            <MeyLabel element="sun" htmlFor="mey-graph-editor-title">
              Title
            </MeyLabel>
            <MeyInput
              element="sun"
              id="mey-graph-editor-title"
              autoFocus
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  saveDialog();
                }
              }}
              placeholder="Card title"
              aria-label="Card title"
            />
          </div>

          <div className="mey-graph-editor__field">
            <MeyLabel element="sun" htmlFor="mey-graph-editor-description">
              Description
            </MeyLabel>
            <textarea
              id="mey-graph-editor-description"
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              placeholder="Add a description"
              aria-label="Card description"
              rows={3}
              className="mey-graph-editor__textarea"
            />
          </div>

          <div className="mey-graph-editor__dialog-actions">
            <MeyButton element="sun" size="sm" onClick={saveDialog}>
              {dialog?.mode === "edit" ? "Save" : "Create"}
            </MeyButton>
            <MeyButton element="sun" size="sm" variant="ghost" onClick={() => setDialog(null)}>
              Cancel
            </MeyButton>
          </div>
        </div>
      </MeyDialog>
    </div>
  );
}
