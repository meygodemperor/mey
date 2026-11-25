"use client";

import { type CSSProperties, type ReactNode } from "react";
import { cn } from "../cn";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyViewport, type MeyViewportTransform } from "../editor/MeyViewport";
import "./mey-graph-canvas.css";

export interface MeyGraphNodeDef {
  id: string;
  /** World-space x/y in px. */
  x: number;
  y: number;
  label: string;
  /** Optional subtitle under the label. */
  sub?: string;
  /** Optional leading glyph (MeyEye, number, emoji…). */
  icon?: ReactNode;
  /** Visual state — drives the node skin. */
  state?: "locked" | "available" | "unlocked" | "selected";
  /** Node card width in px. Default 132. */
  width?: number;
}

export interface MeyGraphEdgeDef {
  id: string;
  from: string;
  to: string;
  /** Optional label riding the curve. */
  label?: string;
}

export interface MeyGraphCanvasProps {
  /** Element brand — voices the nodes. Falls back to MeyProvider. */
  element?: string;
  nodes: MeyGraphNodeDef[];
  edges?: MeyGraphEdgeDef[];
  /** Controlled selection id. */
  value?: string | null;
  onSelect?: (id: string) => void;
  /** Camera (controlled) — pan/zoom from the shared viewport. */
  transform?: MeyViewportTransform;
  onTransformChange?: (t: MeyViewportTransform) => void;
  defaultTransform?: MeyViewportTransform;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyGraphCanvasImplProps extends MeyGraphCanvasProps {
  element: string;
}

/**
 * MeyGraphCanvas — the node/edge stage.
 *
 * Nodes are absolutely positioned cards in world px; edges are curved SVG
 * paths measured between node centres (the SVG sits in the same world
 * layer, so it pans and zooms with the nodes). Pan/zoom is the shared
 * `MeyViewport`. Selection is a click; states are cosmetic v1.
 */
export function MeyGraphCanvas(props: MeyGraphCanvasProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyGraphCanvas");
  const Impl = resolveMeyComponent<MeyGraphCanvasImplProps>(element, "MeyGraphCanvas", MeyGraphCanvasImpl);
  return <Impl {...props} element={element} />;
}

const NODE_W = 132;

function edgePath(a: MeyGraphNodeDef, b: MeyGraphNodeDef): { d: string; lx: number; ly: number } {
  const aw = a.width ?? NODE_W;
  const bw = b.width ?? NODE_W;
  // Out of the source's right edge, into the target's left edge (or reverse
  // for upward connections — always exit the side facing the target).
  const goingRight = b.x >= a.x;
  const x1 = a.x + (goingRight ? aw / 2 : -aw / 2);
  const y1 = a.y;
  const x2 = b.x + (goingRight ? -bw / 2 : bw / 2);
  const y2 = b.y;
  const dx = (x2 - x1) * 0.5;
  return {
    d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
    lx: (x1 + x2) / 2,
    ly: (y1 + y2) / 2 - 8,
  };
}

export function MeyGraphCanvasImpl({
  element,
  nodes,
  edges = [],
  value,
  onSelect,
  transform,
  onTransformChange,
  defaultTransform,
  label = "Graph",
  className,
  style,
}: MeyGraphCanvasImplProps) {
  const theme = useMeyElementTheme(element);
  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div
      data-mey-graph-canvas
      data-element={element}
      className={cn("mey-graph-canvas", className)}
      style={{ ...theme.vars, ...style }}
    >
      <MeyViewport
        element={element}
        transform={transform}
        defaultTransform={defaultTransform}
        onTransformChange={onTransformChange}
        label={label}
        className="mey-graph-canvas__viewport"
      >
        <svg className="mey-graph-canvas__edges" aria-hidden="true">
          {edges.map((edge) => {
            const a = byId.get(edge.from);
            const b = byId.get(edge.to);
            if (!a || !b) return null;
            const { d, lx, ly } = edgePath(a, b);
            return (
              <g key={edge.id} className="mey-graph-canvas__edge">
                <path d={d} fill="none" />
                {edge.label && (
                  <text x={lx} y={ly} textAnchor="middle" className="mey-graph-canvas__edge-label">
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {nodes.map((node) => {
          const isSelected = value === node.id;
          return (
            <button
              key={node.id}
              type="button"
              data-node={node.id}
              data-state={isSelected ? "selected" : node.state ?? "available"}
              className="mey-graph-canvas__node"
              style={{ left: node.x, top: node.y, width: node.width ?? NODE_W }}
              onClick={() => onSelect?.(node.id)}
              aria-current={isSelected ? "true" : undefined}
            >
              {node.icon != null && <span className="mey-graph-canvas__node-icon">{node.icon}</span>}
              <span className="mey-graph-canvas__node-label">{node.label}</span>
              {node.sub && <span className="mey-graph-canvas__node-sub">{node.sub}</span>}
            </button>
          );
        })}
      </MeyViewport>
    </div>
  );
}
