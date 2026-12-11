"use client";

import type { HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyWorkingIndicatorProps extends HTMLAttributes<HTMLSpanElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Status text (default "Working"). */
  label?: string;
}

export interface MeyWorkingIndicatorImplProps extends MeyWorkingIndicatorProps {
  element: MeyElement;
}

/**
 * MeyWorkingIndicator — the transcript's running-state line: pulsing
 * dot + label, shown while the agent streams. Pair with the
 * session-active state from the server (SSE/poll).
 */
export function MeyWorkingIndicator(props: MeyWorkingIndicatorProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyWorkingIndicator");
  const Impl = resolveMeyComponent<MeyWorkingIndicatorImplProps>(element, "MeyWorkingIndicator", MeyWorkingIndicatorImpl);
  return <Impl {...props} element={element} />;
}

function MeyWorkingIndicatorImpl({ element, label = "Working", className, style, ...rest }: MeyWorkingIndicatorImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <span
      {...rest}
      role="status"
      className={["mey-working-indicator", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      <span className="mey-working-indicator__dot" aria-hidden="true" />
      {label}
    </span>
  );
}
