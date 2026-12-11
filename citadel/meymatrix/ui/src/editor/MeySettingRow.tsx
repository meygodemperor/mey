import type { CSSProperties, ReactNode } from "react";
import "./mey-setting-row.css";

export interface MeySettingRowProps {
  /** Setting name, sentence-case as written (never micro-label caps). */
  label: ReactNode;
  /** Optional explanatory line under the label. */
  description?: ReactNode;
  /** The control (switch, select, input…) seated at the right. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeySettingRow — one settings entry: label + description on the left,
 * the control on the right. Pairs with MeySwitch/MeySelect/MeyInput;
 * htmlFor linkage is the caller's (pass the control's id via children).
 */
export function MeySettingRow({ label, description, children, className, style }: MeySettingRowProps) {
  return (
    <div data-mey-setting-row className={["mey-setting-row", className].filter(Boolean).join(" ")} style={style}>
      <div className="mey-setting-row__text">
        <span className="mey-setting-row__label">{label}</span>
        {description != null && <p className="mey-setting-row__description">{description}</p>}
      </div>
      {children != null && <div className="mey-setting-row__control">{children}</div>}
    </div>
  );
}
