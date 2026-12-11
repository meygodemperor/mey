"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SETTINGS_ID, WELCOME_ID, FILES } from "@/lib/workspace";
import { FileChip } from "./SidebarViews";
import { IconGear, IconSearch } from "./icons";

export interface PaletteCommand {
  id: string;
  label: string;
  hint?: string;
}

interface CommandPaletteProps {
  onClose: () => void;
  openFile: (id: string) => void;
  openSpecial: (id: typeof WELCOME_ID | typeof SETTINGS_ID) => void;
  toggleSidebar: () => void;
  togglePanel: () => void;
  showTerminal: () => void;
}

/**
 * CommandPalette — the Ctrl+Shift+P quick-input overlay: filterable
 * list of files and editor commands, keyboard-first.
 */
export function CommandPalette({
  onClose,
  openFile,
  openSpecial,
  toggleSidebar,
  togglePanel,
  showTerminal,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const commands = useMemo<PaletteCommand[]>(() => [
    ...FILES.map((f) => ({ id: `file:${f.id}`, label: f.name, hint: f.path })),
    { id: "cmd:save", label: "File: Save", hint: "Ctrl+S" },
    { id: "cmd:settings", label: "Preferences: Open Settings", hint: "Ctrl+," },
    { id: "cmd:welcome", label: "View: Show Welcome" },
    { id: "cmd:sidebar", label: "View: Toggle Primary Side Bar", hint: "Ctrl+B" },
    { id: "cmd:panel", label: "View: Toggle Panel", hint: "Ctrl+J" },
    { id: "cmd:terminal", label: "Terminal: Create New Terminal", hint: "Ctrl+`" },
  ], []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^>/, "");
    if (!q) return commands;
    return commands.filter((c) => c.label.toLowerCase().includes(q) || (c.hint ?? "").toLowerCase().includes(q));
  }, [commands, query]);

  const run = (cmd: PaletteCommand) => {
    if (cmd.id.startsWith("file:")) openFile(cmd.id.slice(5));
    else if (cmd.id === "cmd:settings") openSpecial(SETTINGS_ID);
    else if (cmd.id === "cmd:welcome") openSpecial(WELCOME_ID);
    else if (cmd.id === "cmd:sidebar") toggleSidebar();
    else if (cmd.id === "cmd:panel") togglePanel();
    else if (cmd.id === "cmd:terminal") showTerminal();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/25 pt-[54px]"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(620px,92vw)] overflow-hidden rounded-[5px] border border-[#3c3c3c] bg-[#252526] shadow-[0_8px_32px_rgba(0,0,0,0.55)]">
        <div className="flex items-center gap-2 border-b border-[#2b2b2b] px-3">
          <span aria-hidden="true" className="text-[13px] text-[#8b8b8b]">
            &gt;
          </span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(filtered.length - 1, c + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === "Enter") {
                const cmd = filtered[cursor];
                if (cmd) run(cmd);
              }
            }}
            placeholder="Type a command or search…"
            aria-label="Command search"
            className="h-[36px] min-w-0 flex-1 bg-transparent text-[13px] text-[#cccccc] outline-none placeholder:text-[#8b8b8b]"
          />
        </div>
        <ul role="listbox" className="max-h-[320px] overflow-auto py-1">
          {filtered.map((cmd, i) => {
            const file = cmd.id.startsWith("file:") ? FILES.find((f) => f.id === cmd.id.slice(5)) : undefined;
            const isCommand = cmd.id === "cmd:settings";
            return (
              <li key={cmd.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={i === cursor}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => run(cmd)}
                  className={
                    i === cursor
                      ? "flex w-full items-center gap-2 bg-[#37373d] px-3 py-[5px] text-left text-[13px] text-white"
                      : "flex w-full items-center gap-2 px-3 py-[5px] text-left text-[13px] text-[#cccccc]"
                  }
                >
                  {file ? (
                    <FileChip kind={file.kind} />
                  ) : isCommand ? (
                    <IconGear size={14} />
                  ) : (
                    <IconSearch size={14} />
                  )}
                  <span className="min-w-0 flex-1 truncate">{cmd.label}</span>
                  {cmd.hint && <span className="text-[11px] text-[#8b8b8b]">{cmd.hint}</span>}
                </button>
              </li>
            );
          })}
          {filtered.length === 0 && (
            <li className="px-3 py-2 text-[13px] text-[#8b8b8b]">No matching commands.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
