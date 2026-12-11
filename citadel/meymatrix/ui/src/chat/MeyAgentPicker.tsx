"use client";

import { useState, type FocusEvent, type HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyAgentOption {
  id: string;
  name: string;
  /** "primary" agents get their own section; "subagent" below. */
  mode: string;
  hidden?: boolean;
  description?: string;
}

export interface MeyAgentPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  agents: MeyAgentOption[];
  /** Selected agent id. */
  value?: string;
  onChange?: (agentId: string) => void;
  /** Button label when nothing is selected (defaults to first primary). */
  placeholder?: string;
}

export interface MeyAgentPickerImplProps extends MeyAgentPickerProps {
  element: MeyElement;
}

/**
 * MeyAgentPicker — the composer agent button (`Build ⌄`) with a
 * popover grouped Primary agents / Subagents. Extracted from
 * MeyPrompt's composer so any AI app gets the same control.
 */
export function MeyAgentPicker(props: MeyAgentPickerProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyAgentPicker");
  const Impl = resolveMeyComponent<MeyAgentPickerImplProps>(element, "MeyAgentPicker", MeyAgentPickerImpl);
  return <Impl {...props} element={element} />;
}

function MeyAgentPickerImpl({ element, agents, value, onChange, placeholder, className, style, ...rest }: MeyAgentPickerImplProps) {
  const theme = useMeyElementTheme(element);
  const [open, setOpen] = useState(false);
  const primary = agents.filter((a) => a.mode === "primary" && !a.hidden);
  const subagents = agents.filter((a) => a.mode === "subagent" && !a.hidden);
  const current = agents.find((a) => a.id === value);
  const label = current?.name ?? placeholder ?? primary[0]?.name ?? "Agent";

  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
  };

  const row = (a: MeyAgentOption) => (
    <button
      key={a.id}
      type="button"
      role="option"
      aria-selected={a.id === value}
      className="mey-agent-picker__item"
      onClick={() => { onChange?.(a.id); setOpen(false); }}
    >
      <span>{a.name}</span>
      {a.id === value && <span aria-hidden="true">✓</span>}
    </button>
  );

  return (
    <div
      {...rest}
      className={["mey-agent-picker", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
      onBlur={onBlur}
    >
      <button
        type="button"
        className="mey-agent-picker__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {label} <span aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div className="mey-agent-picker__pop" role="listbox" aria-label="Agent">
          {primary.length > 0 && <div className="mey-agent-picker__group">Agents</div>}
          {primary.map(row)}
          {subagents.length > 0 && <div className="mey-agent-picker__group">Subagents</div>}
          {subagents.map(row)}
          {agents.length === 0 && <div className="mey-agent-picker__empty">No agents reported</div>}
        </div>
      )}
    </div>
  );
}
