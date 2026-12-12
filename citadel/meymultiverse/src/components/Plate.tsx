/** Engraved plate furniture: folio captions, ruled stat columns, empty plates. */
import type { ReactNode } from "react";

export function PlateLabel({ folio, children }: { folio: string; children: ReactNode }) {
  return (
    <p className="mm-plate-label">
      <span>{folio}</span>
      <span aria-hidden="true" className="mm-rule" />
      <span>{children}</span>
    </p>
  );
}

export function StatColumns({ stats }: { stats: [string, string][] }) {
  return (
    <dl className="mm-stats">
      {stats.map(([label, value]) => (
        <div key={label} className="mm-stat">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyPlate({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mm-empty">
      <p className="mm-plate-label">
        <span>PLATE · —</span>
        <span aria-hidden="true" className="mm-rule" />
        <span>Blank chart</span>
      </p>
      <h3>{title}</h3>
      {children ? <div className="mm-muted">{children}</div> : null}
    </div>
  );
}

export function SeatHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="mm-seat-header">
      <p className="mm-eyebrow">{eyebrow}</p>
      <h1 className="mm-seat-title">{title}</h1>
      {children ? <p className="mm-muted mm-lede">{children}</p> : null}
    </header>
  );
}
