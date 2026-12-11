"use client";

import { useRef, useState } from "react";
import { MeyChatComposer, MeyIcon, MeyModelPicker, type MeyChatComposerAttachment, type MeyModelOption } from "@meymatrix/ui";
import type { AgentInfo, CommandInfo } from "@/lib/opencode";

export interface ComposerAttachment extends MeyChatComposerAttachment {
  dataUrl?: string;
  mime?: string;
}

export interface SessionComposerProps {
  busy?: boolean;
  placeholder?: string;
  onSend: (text: string, attachments: ComposerAttachment[]) => void;
  onStop?: () => void;
  agents: AgentInfo[];
  agent?: string;
  onAgentChange?: (agentId: string) => void;
  showAgent?: boolean;
  models: MeyModelOption[];
  modelValue?: string;
  onModelChange?: (model: MeyModelOption) => void;
  commands: CommandInfo[];
  atItems: Array<{ id: string; label: string; description?: string }>;
  /** Files over the inline size cap are rejected through this callback
   * (they are NOT added as data-less chips the server cannot read). */
  onAttachRejected?: (files: Array<{ name: string; size: number }>) => void;
}

/** The OpenCode composer row: attach (+), agent picker, model picker,
 * wrapping MeyChatComposer (menus, chips, send/stop states). */
export function SessionComposer(props: SessionComposerProps) {
  const { busy, placeholder, onSend, onStop, agents, agent, onAgentChange, showAgent = true, models, modelValue, onModelChange, commands, atItems, onAttachRejected } = props;
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const [agentOpen, setAgentOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const primary = agents.filter((a) => a.mode === "primary" && !a.hidden);
  const subagents = agents.filter((a) => a.mode === "subagent" && !a.hidden);
  const currentAgent = agents.find((a) => a.id === agent);

  const pickFiles = (files: FileList | null) => {
    if (!files) return;
    const rejected: Array<{ name: string; size: number }> = [];
    Array.from(files).forEach((file) => {
      if (file.size > 4_000_000) {
        rejected.push({ name: file.name, size: file.size });
        return;
      }
      const entry: ComposerAttachment = { id: `${Date.now()}-${file.name}`, label: file.name, mime: file.type || undefined };
      const reader = new FileReader();
      reader.onload = () => {
        entry.dataUrl = String(reader.result);
        setAttachments((prev) => [...prev, entry]);
      };
      reader.readAsDataURL(file);
    });
    if (rejected.length) onAttachRejected?.(rejected);
  };

  const agentButton = showAgent && agents.length > 0 ? (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={agentOpen}
        onClick={() => setAgentOpen((o) => !o)}
        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "none", border: 0, color: "var(--mey-text)", font: "inherit", fontSize: 13, cursor: "pointer", padding: "4px 6px", borderRadius: 8 }}
      >
        {currentAgent?.name ?? agent ?? "Build"} <span aria-hidden="true">⌄</span>
      </button>
      {agentOpen && (
        <div style={{ position: "absolute", left: 0, bottom: "calc(100% + 8px)", zIndex: 40, minWidth: 200, background: "var(--mey-overlay, var(--mey-surface))", border: "1px solid var(--mey-line-strong)", borderRadius: 10, padding: 4, boxShadow: "var(--mey-shadow)" }} role="listbox" aria-label="Agent">
          {primary.length > 0 && <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--mey-text-muted)", padding: "6px 8px 2px" }}>Agents</div>}
          {primary.map((a) => (
            <button key={a.id} type="button" role="option" aria-selected={a.id === agent} className="oc-settings-nav-item" onClick={() => { onAgentChange?.(a.id); setAgentOpen(false); }}>
              {a.name}{a.id === agent ? " ✓" : ""}
            </button>
          ))}
          {subagents.length > 0 && <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--mey-text-muted)", padding: "8px 8px 2px" }}>Subagents</div>}
          {subagents.map((a) => (
            <button key={a.id} type="button" role="option" aria-selected={a.id === agent} className="oc-settings-nav-item" onClick={() => { onAgentChange?.(a.id); setAgentOpen(false); }}>
              {a.name}{a.id === agent ? " ✓" : ""}
            </button>
          ))}
        </div>
      )}
    </div>
  ) : null;

  return (
    <MeyChatComposer
      busy={busy}
      placeholder={placeholder}
      onStop={onStop}
      onSend={(text) => {
        onSend(text, attachments);
        setAttachments([]);
      }}
      attachments={attachments}
      onRemoveAttachment={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
      slashItems={commands.map((c) => ({ id: c.name, label: c.name, description: c.description }))}
      atItems={atItems}
      leading={
        <>
          <button
            type="button"
            className="oc-topbar__icon"
            aria-label="Add images and files"
            title="Attach files"
            onClick={() => fileRef.current?.click()}
          >
            <MeyIcon name="plus" size={16} />
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            aria-label="Attach files"
            onChange={(e) => { pickFiles(e.target.files); e.target.value = ""; }}
          />
          {agentButton}
          {models.length > 0 && (
            <MeyModelPicker models={models} value={modelValue} onChange={onModelChange} placeholder="Select model" />
          )}
        </>
      }
    />
  );
}
