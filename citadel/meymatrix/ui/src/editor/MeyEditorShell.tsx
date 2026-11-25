"use client";

import { type CSSProperties, type ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./mey-editor-shell.css";

export interface MeyEditorShellProps {
  /** Element brand — voices the app chrome. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Nav clearance on desktop (the fixed top bar + eye + plate). Default 12rem. */
  topClearance?: string;
  /** Nav clearance on mobile (the fixed bottom dock). Default 11rem. */
  bottomClearance?: string;
  /** Render a status/statusbar strip at the very bottom of the frame. */
  statusbar?: ReactNode;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export interface MeyEditorShellImplProps extends MeyEditorShellProps {
  element: string;
}

/**
 * MeyEditorShell — the app frame for engine pages.
 *
 * Locks the document: the page itself never scrolls (no overscroll, no
 * bounce), and the frame owns exactly one viewport box — from the fixed
 * nav's bottom edge to the mobile dock's top edge. Everything inside is
 * panes that scroll themselves. This is the "it's an app, not a page"
 * contract.
 */
export function MeyEditorShell(props: MeyEditorShellProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyEditorShell");
  const Impl = resolveMeyComponent<MeyEditorShellImplProps>(element, "MeyEditorShell", MeyEditorShellImpl);
  return <Impl {...props} element={element} />;
}

export function MeyEditorShellImpl({
  element,
  topClearance = "12rem",
  bottomClearance = "11rem",
  statusbar,
  className,
  style,
  children,
}: MeyEditorShellImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <div
      data-mey-editor-shell
      data-element={element}
      className={["mey-editor-shell", className].filter(Boolean).join(" ")}
      style={{
        ...theme.vars,
        "--editor-top": topClearance,
        "--editor-bottom": bottomClearance,
        ...style,
      }}
    >
      <div className="mey-editor-shell__frame">{children}</div>
      {statusbar && <div className="mey-editor-shell__statusbar">{statusbar}</div>}
    </div>
  );
}
