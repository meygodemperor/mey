import { ALLIANCE_EDGES, ALLIANCE_NODES } from "@/lib/landing";
import type { AllianceData } from "@/lib/board-types";

/**
 * AllianceDiagram — the linked-agencies map rendered FROM database
 * rows (agency nodes with stored positions, link routes). Falls back
 * to the landing constants when no data is passed (legacy callers).
 * Pure SVG, no canvas.
 */
export default function AllianceDiagram({ data }: { data?: AllianceData }) {
  const nodes = data
    ? data.nodes.map((n) => ({ id: n.slug, label: n.label, x: n.x, y: n.y, status: n.status, kind: n.kind }))
    : ALLIANCE_NODES.map((n) => ({ id: n.id, label: n.label, x: n.x, y: n.y, status: "active", kind: "ward" }));
  const edges: [string, string][] = data ? data.edges : ALLIANCE_EDGES;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <svg
      viewBox="0 0 400 360"
      className="h-auto w-full"
      role="img"
      aria-label={`Alliance network: ${nodes.length} agencies on ${edges.length} routes — ${nodes.map((n) => n.label).join(", ")}`}
    >
      {edges.map(([a, b]) => {
        const na = byId.get(a);
        const nb = byId.get(b);
        if (!na || !nb) return null;
        return (
          <line
            key={`${a}-${b}`}
            x1={na.x}
            y1={na.y}
            x2={nb.x}
            y2={nb.y}
            stroke="#0066ff"
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeDasharray="5 5"
          />
        );
      })}
      {nodes.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r="15" fill="none" stroke="#0066ff" strokeOpacity={n.status === "applicant" ? 0.25 : 0.45} strokeWidth="1.2" strokeDasharray={n.status === "applicant" ? "3 3" : undefined} />
          <circle cx={n.x} cy={n.y} r="8" fill={n.kind === "private" ? "#0d47a1" : "#0066ff"} />
          <text
            x={Math.min(338, Math.max(62, n.x))}
            y={n.y - 24}
            textAnchor="middle"
            fontSize="11"
            fill="var(--mey-text-muted)"
            style={{ fontFamily: "var(--mey-font-mono, ui-monospace, monospace)" }}
          >
            {n.label.length > 18 ? `${n.label.slice(0, 17)}…` : n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
