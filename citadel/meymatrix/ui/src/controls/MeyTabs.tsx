"use client";

import {
  createContext,
  useContext,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./mey-tabs.css";

interface MeyTabsContextValue {
  value: string;
  select: (value: string) => void;
  baseId: string;
}

/** Shared with brand re-builds so their tabs reuse the generic row/panel set. */
export const MeyTabsContext = createContext<MeyTabsContextValue | null>(null);

function useMeyTabs(component: string): MeyTabsContextValue {
  const ctx = useContext(MeyTabsContext);
  if (!ctx) throw new Error(`${component}: must be rendered inside <MeyTabs>.`);
  return ctx;
}

/**
 * The tabs management contract shared by MeyTabs (traditional tabs) and
 * MeyMandalaTabs (the mandala special case), so both read as one system.
 */
export interface MeyTabsValueProps {
  /** Controlled selected tab value. */
  value?: string;
  /** Uncontrolled initial selected tab value. */
  defaultValue?: string;
  /** Fired with the new selected tab value. */
  onValueChange?: (value: string) => void;
}

export interface MeyTabsProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange">, MeyTabsValueProps {
  /** Element whose accent marks the active tab. Falls back to MeyProvider. */
  element?: MeyElement;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

export interface MeyTabsImplProps extends MeyTabsProps {
  element: MeyElement;
}

/**
 * MeyTabs — traditional tabs management: a tab strip with panels (the
 * general system). Native buttons, local state, no Radix. The mandala
 * special case next to it is MeyMandalaTabs (a strip that opens as its
 * mandala instead of swapping panels; the panel contract is incompatible,
 * so it stays separate) — both share MeyTabsValueProps.
 */
export function MeyTabs(props: MeyTabsProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyTabs");
  const Impl = resolveMeyComponent<MeyTabsImplProps>(element, "MeyTabs", MeyTabsFallback);
  return <Impl {...props} element={element} />;
}

function MeyTabsFallback({
  element,
  value,
  defaultValue = "",
  onValueChange,
  className,
  style,
  cssVars,
  children,
  ...rest
}: MeyTabsImplProps) {
  const theme = useMeyElementTheme(element);
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [internal, setInternal] = useState(defaultValue);
  const controlled = value !== undefined;
  const resolved = controlled ? value : internal;

  const select = (next: string) => {
    if (!controlled) setInternal(next);
    onValueChange?.(next);
  };

  return (
    <MeyTabsContext.Provider value={{ value: resolved, select, baseId }}>
      <div
        {...rest}
        className={cn("mey-tabs", className)}
        style={{ ...theme.vars, ...cssVars, ...style }}
        data-mey-tabs
        data-element={element}
      >
        {children}
      </div>
    </MeyTabsContext.Provider>
  );
}

/** The tab row. */
export function MeyTabsList({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      role="tablist"
      className={cn("mey-tabs__list", className)}
      data-mey-tabs-list
    />
  );
}

export interface MeyTabsTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

/** One tab button. Arrow keys move focus across the row. */
export function MeyTabsTrigger({ value, className, onClick, onKeyDown, ...rest }: MeyTabsTriggerProps) {
  const ctx = useMeyTabs("MeyTabsTrigger");
  const active = ctx.value === value;

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    const list = event.currentTarget.closest('[role="tablist"]');
    // Disabled tabs never take roving focus (a disabled button cannot be
    // focused, so including it would break the index math and strand
    // focus on Arrow/Home/End). The trigger they belong to stays
    // unfocusable by pointer too — disabled is native.
    const tabs = Array.from(list?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []).filter(
      (tab) => !tab.disabled,
    );
    if (!tabs.length) return;
    const current = tabs.indexOf(event.currentTarget);
    let next = current;
    if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
    if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    event.preventDefault();
    tabs[next]?.focus();
  };

  return (
    <button
      {...rest}
      type="button"
      role="tab"
      id={`${ctx.baseId}-tab-${value}`}
      aria-selected={active}
      aria-controls={`${ctx.baseId}-panel-${value}`}
      tabIndex={active ? 0 : -1}
      data-state={active ? "active" : "inactive"}
      className={cn("mey-tabs__trigger", className)}
      onClick={(event) => {
        ctx.select(value);
        onClick?.(event);
      }}
      onKeyDown={handleKeyDown}
    />
  );
}

export interface MeyTabLabelProps {
  /** The tab's value — matches the surrounding trigger to detect active. */
  value: string;
  /** Glyph shown at every size. */
  icon: ReactNode;
  /** Words — desktop always, mobile only while active. */
  label: ReactNode;
  /** Count chip riding the icon — mobile, while inactive. Omit for plain tabs. */
  badge?: ReactNode;
  className?: string;
}

/**
 * Responsive tab face — icon + words on desktop; on phones the active tab
 * keeps its words while the rest collapse to badged icons. Visual only:
 * put the full name in the trigger's `aria-label`/`title`, since the words
 * leave the a11y tree on mobile when inactive.
 */
export function MeyTabLabel({ value, icon, label, badge, className }: MeyTabLabelProps) {
  const { value: current } = useMeyTabs("MeyTabLabel");
  const active = current === value;
  return (
    <span className={cn("relative inline-flex items-center gap-1.5 p-1", className)}>
      {icon}
      <span className={active ? undefined : "hidden sm:inline"}>{label}</span>
      {badge !== undefined && !active && (
        <span
          className="absolute -top-0.5 -right-1 grid min-w-4 place-items-center rounded-full px-0.5 text-[0.6rem] leading-tight font-bold tabular-nums sm:hidden"
          style={{ backgroundColor: "#1a0b0b", color: "#fff" }}
        >
          {badge}
        </span>
      )}
    </span>
  );
}

export interface MeyTabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
}

/** One tab panel. Inactive panels stay mounted but hidden. */
export function MeyTabsContent({ value, className, ...rest }: MeyTabsContentProps) {
  const ctx = useMeyTabs("MeyTabsContent");
  const active = ctx.value === value;
  return (
    <div
      {...rest}
      role="tabpanel"
      id={`${ctx.baseId}-panel-${value}`}
      aria-labelledby={`${ctx.baseId}-tab-${value}`}
      data-state={active ? "active" : "inactive"}
      hidden={!active}
      className={cn("mey-tabs__content", className)}
    />
  );
}
