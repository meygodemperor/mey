"use client";

import {
  useCallback,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyMode, themeVarsFor } from "../brand/MeyMode";
import "./mey-pane.css";

export interface MeyPaneProps {
  /** Element brand — voices the frame. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Pane title in the title bar. Omit for a bare pane. */
  title?: ReactNode;
  /** Collapsed by default. */
  defaultCollapsed?: boolean;
  /** Collapsed state (controlled). */
  collapsed?: boolean;
  /** Collapse callback. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Hide the title bar (e.g. a bare stage pane). */
  bare?: boolean;
  /** Right-aligned actions in the title bar (… menus, + buttons). */
  actions?: ReactNode;
  /** Fill the parent box (height: 100%). Workbench slots fill by default
   * via CSS scoping; standalone panes pass `fill` explicitly. */
  fill?: boolean;
  /** Content area is a scrolling region. Default true. */
  scroll?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export interface MeyPaneImplProps extends MeyPaneProps {
  element: MeyElement;
}

/**
 * MeyPane — one framed region of a workbench.
 *
 * The title bar is a button that collapses the body; a collapsed pane keeps
 * only the bar (the whole region never scrolls — the body does, and only
 * when `scroll` is on).
 */
export function MeyPane(props: MeyPaneProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyPane");
  const Impl = resolveMeyComponent<MeyPaneImplProps>(element, "MeyPane", MeyPaneImpl);
  return <Impl {...props} element={element} />;
}

export function MeyPaneImpl({
  element,
  title,
  defaultCollapsed = false,
  collapsed: collapsedProp,
  onCollapsedChange,
  bare = false,
  actions,
  fill = false,
  scroll = true,
  className,
  style,
  children,
}: MeyPaneImplProps) {
  const { mode } = useMeyMode();
  const theme = themeVarsFor(element, mode);
  const [inner, setInner] = useState(defaultCollapsed);
  const collapsed = collapsedProp ?? inner;
  const toggle = useCallback(() => {
    const next = !collapsed;
    if (collapsedProp === undefined) setInner(next);
    onCollapsedChange?.(next);
  }, [collapsed, collapsedProp, onCollapsedChange]);

  return (
    <section
      data-mey-pane
      data-element={element}
      data-collapsed={collapsed || undefined}
      className={cn("mey-pane", className)}
      style={{ ...theme, ...(fill ? { height: "100%" } as CSSProperties : {}), ...style }}
    >
      {!bare && (
        <header className="mey-pane__bar">
          {title != null ? (
            <button type="button" className="mey-pane__title" onClick={toggle} aria-expanded={!collapsed}>
              <span className="mey-pane__chevron" aria-hidden="true">
                {collapsed ? "▸" : "▾"}
              </span>
              {title}
            </button>
          ) : (
            <span className="mey-pane__title mey-pane__title--plain">{title}</span>
          )}
          <span className="mey-pane__actions">{actions}</span>
        </header>
      )}
      {!collapsed && (
        <div className={cn("mey-pane__body", scroll && "mey-pane__body--scroll")}>{children}</div>
      )}
    </section>
  );
}
