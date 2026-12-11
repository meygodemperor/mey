import { ALLIANCE_EDGES, ALLIANCE_NODES } from "@/lib/landing";

/**
 * AllianceDiagram — the linked-agencies map as an honest diagram:
 * agency nodes on dashed routes, counts derived from the data module
 * beside it. Pure SVG, no canvas.
 */
export default function AllianceDiagram() {
  const byId = new Map(ALLIANCE_NODES.map((n) => [n.id, n]));
  return (
    <svg
      viewBox="0 0 400 360"
      className="h-auto w-full"
      role="img"
      aria-label={`Alliance network: ${ALLIANCE_NODES.length} agencies on ${ALLIANCE_EDGES.length} routes — ${ALLIANCE_NODES.map((n) => n.label).join(", ")}`}
    >
      {ALLIANCE_EDGES.map(([a, b]) => {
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
      {ALLIANCE_NODES.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r="15" fill="none" stroke="#0066ff" strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx={n.x} cy={n.y} r="8" fill="#0066ff" />
          <text
            x={n.x}
            y={n.y - 24}
            textAnchor="middle"
            fontSize="11"
            fill="var(--mey-text-muted)"
            style={{ fontFamily: "var(--mey-font-mono, ui-monospace, monospace)" }}
          >
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
