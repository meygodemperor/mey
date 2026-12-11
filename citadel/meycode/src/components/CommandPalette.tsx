"use client";

import { MeyIcon, MeyQuickInput, type MeyQuickItem } from "@meymatrix/ui";
import { SETTINGS_ID, WELCOME_ID, FILES } from "@/lib/workspace";
import { FileChip } from "./SidebarViews";

interface CommandPaletteProps {
  onClose: () => void;
  openFile: (id: string) => void;
  openSpecial: (id: typeof WELCOME_ID | typeof SETTINGS_ID) => void;
  toggleSidebar: () => void;
  togglePanel: () => void;
  showTerminal: () => void;
}

/**
 * CommandPalette — Ctrl+Shift+P overlay, composed from kit MeyQuickInput
 * (filtering, cursor keys, sections) over the app's backdrop. Items are
 * the workspace files plus editor commands.
 */
export function CommandPalette({
  onClose,
  openFile,
  openSpecial,
  toggleSidebar,
  togglePanel,
  showTerminal,
}: CommandPaletteProps) {
  const items: MeyQuickItem[] = [
    ...FILES.map((f) => ({
      id: `file:${f.id}`,
      label: f.name,
      hint: f.path,
      section: "Files",
      icon: <FileChip kind={f.kind} />,
    })),
    { id: "cmd:save", label: "File: Save", hint: "Ctrl+S", section: "Commands", icon: <MeyIcon name="search" size={14} /> },
    { id: "cmd:settings", label: "Preferences: Open Settings", hint: "Ctrl+,", section: "Commands", icon: <MeyIcon name="gear" size={14} /> },
    { id: "cmd:welcome", label: "View: Show Welcome", section: "Commands", icon: <MeyIcon name="search" size={14} /> },
    { id: "cmd:sidebar", label: "View: Toggle Primary Side Bar", hint: "Ctrl+B", section: "Commands", icon: <MeyIcon name="search" size={14} /> },
    { id: "cmd:panel", label: "View: Toggle Panel", hint: "Ctrl+J", section: "Commands", icon: <MeyIcon name="search" size={14} /> },
    { id: "cmd:terminal", label: "Terminal: Create New Terminal", hint: "Ctrl+`", section: "Commands", icon: <MeyIcon name="search" size={14} /> },
  ];

  const run = (id: string) => {
    if (id.startsWith("file:")) openFile(id.slice(5));
    else if (id === "cmd:settings") openSpecial(SETTINGS_ID);
    else if (id === "cmd:welcome") openSpecial(WELCOME_ID);
    else if (id === "cmd:sidebar") toggleSidebar();
    else if (id === "cmd:panel") togglePanel();
    else if (id === "cmd:terminal") showTerminal();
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
      <div className="w-[min(620px,92vw)]">
        <MeyQuickInput items={items} onSelect={run} onClose={onClose} />
      </div>
    </div>
  );
}
