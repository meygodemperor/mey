"use client";

import type { CSSProperties, HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyUsageMeterProps extends HTMLAttributes<HTMLSpanElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Tokens (or any unit) currently used. */
  used: number;
  /** Context limit in the same unit. */
  limit: number;
  /** Override the compact label (default derives from `used`). */
  label?: string;
  /** Show the percentage instead of the compact count. */
  showPercent?: boolean;
}

export interface MeyUsageMeterImplProps extends MeyUsageMeterProps {
  element: MeyElement;
}

export function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "")}k`;
  return String(Math.round(n));
}

/**
 * MeyUsageMeter — the context-window gauge from session headers: a small
 * progress ring plus a compact count ("46k") or percentage. Ring fill,
 * label, and title all derive from used/limit.
 */
export function MeyUsageMeter(props: MeyUsageMeterProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyUsageMeter");
  const Impl = resolveMeyComponent<MeyUsageMeterImplProps>(element, "MeyUsageMeter", MeyUsageMeterImpl);
  return <Impl {...props} element={element} />;
}

function MeyUsageMeterImpl({ element, used, limit, label, showPercent, className, style, ...rest }: MeyUsageMeterImplProps) {
  const theme = useMeyElementTheme(element);
  const pct = limit > 0 ? Math.min(100, Math.max(0, (used / limit) * 100)) : 0;
  const r = 7;
  const c = 2 * Math.PI * r;
  const text = label ?? (showPercent ? `${Math.round(pct)}%` : formatCompactCount(used));
  const ringStyle: CSSProperties = { transform: "rotate(-90deg)", transformOrigin: "center" };
  return (
    <span
      {...rest}
      className={["mey-usage-meter", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
      title={`${Math.round(used).toLocaleString("en-US")} / ${Math.round(limit).toLocaleString("en-US")} (${Math.round(pct)}%)`}
    >
      <svg className="mey-usage-meter__ring" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={ringStyle}>
        <circle cx="9" cy="9" r={r} fill="none" strokeWidth="2" className="mey-usage-meter__track" />
        <circle
          cx="9" cy="9" r={r} fill="none" strokeWidth="2" strokeLinecap="round"
          className="mey-usage-meter__fill"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
        />
      </svg>
      <span className="mey-usage-meter__label">{text}</span>
    </span>
  );
}
