import type { MeyExplorerProp } from "./registry";

/** Renders the documented props of a catalog entry. */
export function MeyPropsTable({ props }: { props: MeyExplorerProp[] }) {
  if (props.length === 0) return <p className="text-sm text-text-muted">No props documented.</p>;
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-surface/60 text-xs uppercase tracking-wider text-text-muted">
          <tr>
            <th className="px-3 py-2 font-medium">Prop</th>
            <th className="px-3 py-2 font-medium">Type</th>
            <th className="px-3 py-2 font-medium">Default</th>
            <th className="px-3 py-2 font-medium">Description</th>
          </tr>
        </thead>
        <tbody>
          {props.map((p) => (
            <tr key={p.name} className="border-t border-line align-top">
              <td className="px-3 py-2 font-mono text-xs text-accent">{p.name}</td>
              <td className="px-3 py-2 font-mono text-xs text-text-muted">{p.type}</td>
              <td className="px-3 py-2 font-mono text-xs text-text-muted">{p.default ?? "—"}</td>
              <td className="px-3 py-2 text-text-muted">{p.description ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
