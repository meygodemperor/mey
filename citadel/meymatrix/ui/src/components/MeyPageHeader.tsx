import type { CSSProperties, ReactNode } from "react";
import type { MeyCoreElement } from "../elements";
import { MeyEye } from "../eye/MeyEye";
import "./mey-page-header.css";

export interface MeyPageHeaderProps {
  /** Element whose eye pairs with the title (left of the text block).
   * Owner rule: titles sit with their eye; words stay in aria-labels. */
  eye?: MeyCoreElement;
  /** Eye size in px (default 40). */
  eyeSize?: number;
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
export function MeyPageHeader({ eye, eyeSize = 40, kicker, title, description, actions, className, style }: MeyPageHeaderProps) {
  return (
    <header className={["mey-page-header", className].filter(Boolean).join(" ")} style={style} data-mey-page-header>
      {eye ? (
        <span className="mey-page-header__eye" aria-hidden="true">
          <MeyEye element={eye} size={eyeSize} />
        </span>
      ) : null}
      <div className="mey-page-header__text">
        {kicker ? <p className="mey-page-header__kicker">{kicker}</p> : null}
        <h1 className="mey-page-header__title">{title}</h1>
        {description ? <div className="mey-page-header__description">{description}</div> : null}
      </div>
      {actions ? <div className="mey-page-header__actions">{actions}</div> : null}
    </header>
  );
}
