import type { CSSProperties, ReactNode } from "react";
import "./mey-page-header.css";

export interface MeyPageHeaderProps {
  /** Small letterspaced eyebrow above the title (the "kicker"). */
  kicker?: ReactNode;
  title: ReactNode;
  /** Supporting line under the title. */
  description?: ReactNode;
  /** Right-aligned actions (buttons, tabs, search…). */
  actions?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyPageHeader — the page-title block every Mey app hand-rolls today:
 * eyebrow kicker, display title, supporting line, optional actions.
 * Server-safe presentational; voices via --mey-pageheader-* slots over
 * L2 typography tokens (packs re-skin by tokens alone).
 */
export function MeyPageHeader({ kicker, title, description, actions, className, style }: MeyPageHeaderProps) {
  return (
    <header className={["mey-page-header", className].filter(Boolean).join(" ")} style={style} data-mey-page-header>
      <div className="mey-page-header__text">
        {kicker ? <p className="mey-page-header__kicker">{kicker}</p> : null}
        <h1 className="mey-page-header__title">{title}</h1>
        {description ? <div className="mey-page-header__description">{description}</div> : null}
      </div>
      {actions ? <div className="mey-page-header__actions">{actions}</div> : null}
    </header>
  );
}
