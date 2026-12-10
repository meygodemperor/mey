"use client";

import type { HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyActionButton } from "../components/MeyActionButton";
import "./chat.css";

export type MeyPermissionDecision = "once" | "always" | "reject";

export interface MeyPermissionCardProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** What is being asked ("Run shell command", tool name…). */
  label: string;
  /** Expandable detail payload. */
  detail?: ReactNode;
  /** Decision handler — once / always / reject. */
  onDecision?: (decision: MeyPermissionDecision) => void;
}

export interface MeyPermissionCardImplProps extends MeyPermissionCardProps {
  element: MeyElement;
}

/** MeyPermissionCard — an agent asking permission, as a sun plate. */
export function MeyPermissionCard(props: MeyPermissionCardProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyPermissionCard");
  const Impl = resolveMeyComponent<MeyPermissionCardImplProps>(element, "MeyPermissionCard", MeyPermissionCardImpl);
  return <Impl {...props} element={element} />;
}

function MeyPermissionCardImpl({ element, label, detail, onDecision, className, style, ...rest }: MeyPermissionCardImplProps) {
  const theme = useMeyElementTheme(element);
  const classes = ["mey-permission-card", className].filter(Boolean).join(" ");
  return (
    <div {...rest} className={classes} style={{ ...theme.vars, ...style }} data-mey-chat data-element={element}>
      <p className="mey-permission-card__label">{label}</p>
      {detail && (
        <details>
          <summary style={{ cursor: "pointer", fontSize: 12, opacity: 0.6 }}>Details</summary>
          <div style={{ marginTop: 4, fontSize: 11, opacity: 0.8, overflowWrap: "anywhere" }}>{detail}</div>
        </details>
      )}
      <div className="mey-permission-card__actions">
        <MeyActionButton element={element} icon="x" label="Deny" text="Deny" onClick={() => onDecision?.("reject")} />
        <MeyActionButton element={element} icon="check" label="Allow once" text="Allow once" onClick={() => onDecision?.("once")} />
        <MeyActionButton element={element} color="sun" icon="check" label="Always allow" text="Always" onClick={() => onDecision?.("always")} />
      </div>
    </div>
  );
}
