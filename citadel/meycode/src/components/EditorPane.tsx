"use client";

import { memo, useMemo, useState } from "react";
import {
  MeyButton,
  MeyEditorTabs,
  MeyEye,
  MeyInput,
  MeyLabel,
  MeySelect,
  MeySourceView,
  MeySwitch,
} from "@meymatrix/ui";
import { SETTINGS_ID, WELCOME_ID, fileById } from "@/lib/workspace";
import { FileChip } from "./SidebarViews";
import { IconChevronRight, IconGear, IconSplit } from "./icons";

interface EditorPaneProps {
  openTabs: string[];
  activeId: string;
  dirtyIds: Set<string>;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onOpenPalette: () => void;
}

function tabLabel(id: string): string {
  if (id === WELCOME_ID) return "Welcome";
  if (id === SETTINGS_ID) return "Settings";
  return fileById(id)?.name ?? id;
}

function tabIcon(id: string) {
  if (id === WELCOME_ID) return <MeyEye element="code" size={14} />;
  if (id === SETTINGS_ID) return <IconGear size={14} />;
  const file = fileById(id);
  return file ? <FileChip kind={file.kind} /> : null;
}

/** Scaled line segments standing in for the editor minimap. */
const Minimap = memo(function Minimap({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div
      aria-hidden="true"
      data-meycode-minimap
      className="relative hidden w-[74px] flex-none overflow-hidden border-l border-transparent px-1.5 py-[6px] lg:block"
    >
      <div className="flex h-full flex-col gap-[2px]">
        {lines.map((line, i) => {
          const trimmed = line.trimStart();
          const indent = line.length - trimmed.length;
          const width = Math.min(100, 12 + trimmed.length * 1.55);
          const color = trimmed.startsWith("//") || trimmed.startsWith("#")
            ? "#6a9955"
            : trimmed.startsWith("import") || trimmed.startsWith("export")
              ? "#569cd6"
              : /^[A-Z]/.test(trimmed)
                ? "#4ec9b0"
                : trimmed.includes('"') || trimmed.includes("`")
                  ? "#ce9178"
                  : "#5a5a5a";
          return (
            <div key={i} className="flex flex-1 items-center" style={{ paddingLeft: `${indent * 2}px` }}>
              <span
                className="block h-[2px] rounded-[1px]"
                style={{ width: `${width}%`, background: color, opacity: trimmed ? 0.6 : 0 }}
              />
            </div>
          );
        })}
      </div>
      <div className="absolute top-[6px] right-0 left-0 h-[18%] border-y border-white/10 bg-white/[0.04]" />
    </div>
  );
});

const SHORTCUTS: [string, string][] = [
  ["Show All Commands", "Ctrl+Shift+P"],
  ["Go to File…", "Ctrl+P"],
  ["Find in Files", "Ctrl+Shift+F"],
  ["Toggle Terminal", "Ctrl+`"],
  ["Toggle Panel", "Ctrl+J"],
  ["Preferences: Open Settings", "Ctrl+,"],
];

function WelcomeView({ onOpenPalette }: { onOpenPalette: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 overflow-auto px-6 py-10">
      <div aria-hidden="true" className="opacity-30">
        <MeyEye element="code" size={150} />
      </div>
      <div className="w-full max-w-[420px]">
        <p className="mb-3 text-center text-[13px] text-[#8b8b8b]">
          MeyCode — the editor, recreated with Mey components
        </p>
        <ul className="space-y-1.5">
          {SHORTCUTS.map(([label, keys]) => (
            <li key={label} className="flex items-baseline justify-between text-[13px]">
              <button
                type="button"
                onClick={onOpenPalette}
                className="text-[#3794ff] hover:underline"
              >
                {label}
              </button>
              <span className="flex items-center gap-1 text-[#8b8b8b]">
                {keys.split("+").map((k, i) => (
                  <span key={i} className="flex items-center gap-1">
                    {i > 0 && <span aria-hidden="true">+</span>}
                    <kbd className="rounded-[3px] border border-[#3c3c3c] bg-[#2d2d2d] px-1.5 py-px text-[11px] text-[#cccccc]">{k}</kbd>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex gap-2">
        <MeyButton variant="default" onClick={onOpenPalette}>
          Open File…
        </MeyButton>
        <MeyButton variant="secondary">Open Folder…</MeyButton>
      </div>
    </div>
  );
}

const SETTING_ROWS: { id: string; label: string; detail: string; initial: boolean }[] = [
  { id: "minimap", label: "Editor: Minimap", detail: "Show the code minimap on the right of the editor.", initial: true },
  { id: "brackets", label: "Editor: Bracket Colorization", detail: "Colorize matching brackets and tags.", initial: true },
  { id: "smooth", label: "Editor: Smooth Scrolling", detail: "Animate scrolling with easing.", initial: false },
  { id: "autosave", label: "Files: Auto Save", detail: "Save files automatically after a delay.", initial: false },
];

function SettingsView() {
  const [switches, setSwitches] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SETTING_ROWS.map((r) => [r.id, r.initial])),
  );
  const [fontSize, setFontSize] = useState("13");
  return (
    <div className="h-full overflow-auto px-6 py-5">
      <div className="mx-auto max-w-[720px]">
        <h2 className="mb-3 text-[20px] font-normal text-[#cccccc]">Settings</h2>
        <MeyInput aria-label="Search settings" placeholder="Search settings" className="mb-5" />
        <ul className="divide-y divide-[#2b2b2b]">
          {SETTING_ROWS.map((row) => (
            <li key={row.id} className="flex items-start justify-between gap-6 py-3">
              <div>
                <MeyLabel htmlFor={`setting-${row.id}`} className="text-[13px] text-[#cccccc]" style={{ textTransform: "none", letterSpacing: 0 }}>
                  {row.label}
                </MeyLabel>
                <p className="mt-0.5 text-[12px] text-[#8b8b8b]">{row.detail}</p>
              </div>
              <MeySwitch
                id={`setting-${row.id}`}
                aria-label={row.label}
                checked={switches[row.id]}
                onCheckedChange={(v) => setSwitches((s) => ({ ...s, [row.id]: v }))}
              />
            </li>
          ))}
          <li className="flex items-center justify-between gap-6 py-3">
            <div>
              <MeyLabel htmlFor="setting-fontsize" className="text-[13px] text-[#cccccc]" style={{ textTransform: "none", letterSpacing: 0 }}>
                Editor: Font Size
              </MeyLabel>
              <p className="mt-0.5 text-[12px] text-[#8b8b8b]">Controls the font size in pixels.</p>
            </div>
            <MeySelect
              id="setting-fontsize"
              aria-label="Editor font size"
              value={fontSize}
              onChange={(e) => setFontSize(e.target.value)}
              className="w-[110px]"
            >
              <option value="12">12</option>
              <option value="13">13</option>
              <option value="14">14</option>
              <option value="16">16</option>
            </MeySelect>
          </li>
        </ul>
        <div className="mt-5 border-t border-[#2b2b2b] pt-4">
          <p className="mb-2 text-[11px] tracking-wide text-[#8b8b8b] uppercase">settings.json</p>
          <MeySourceView
            language="json"
            fontSize={12.5}
            label="Settings JSON"
            value={`{\n  "editor.minimap.enabled": ${switches.minimap},\n  "editor.bracketPairColorization.enabled": ${switches.brackets},\n  "editor.smoothScrolling": ${switches.smooth},\n  "files.autoSave": "${switches.autosave ? "afterDelay" : "off"}",\n  "editor.fontSize": ${fontSize}\n}`}
            className="rounded-[4px] border border-[#2b2b2b]"
          />
        </div>
      </div>
    </div>
  );
}

export function EditorPane({
  openTabs,
  activeId,
  dirtyIds,
  onSelect,
  onClose,
  onOpenPalette,
}: EditorPaneProps) {
  const file = fileById(activeId);
  const breadcrumb = useMemo(() => {
    if (activeId === WELCOME_ID) return ["Welcome"];
    if (activeId === SETTINGS_ID) return ["User", "Settings"];
    if (!file) return [];
    const parts = file.path.split(" / ");
    const symbol =
      activeId === "src/App.tsx"
        ? "App"
        : activeId === "src/lib/api.ts"
          ? "fetchCounter"
          : activeId === "src/components/CounterButton.tsx"
            ? "CounterButton"
            : null;
    return symbol ? [...parts, symbol] : parts;
  }, [activeId, file]);

  return (
    <div className="flex h-full min-w-0 flex-col bg-[#1e1e1e]">
      <div className="flex items-stretch">
        <MeyEditorTabs
          tabs={openTabs.map((id) => ({
            id,
            label: tabLabel(id),
            icon: tabIcon(id),
            dirty: dirtyIds.has(id),
          }))}
          activeId={activeId}
          onSelect={onSelect}
          onClose={onClose}
          className="min-w-0 flex-1"
        />
        <div className="flex items-center border-b border-[#2b2b2b] bg-[#252526] px-1.5">
          <MeyButton variant="ghost" size="sm" aria-label="Split Editor Right" title="Split Editor Right (Ctrl+\\)" className="!px-1 text-[#8b8b8b]">
            <IconSplit size={15} />
          </MeyButton>
        </div>
      </div>

      <nav aria-label="Breadcrumbs" className="flex h-[22px] flex-none items-center gap-0.5 overflow-hidden px-3 text-[12.5px] text-[#8b8b8b] select-none">
        {breadcrumb.map((part, i) => (
          <span key={i} className="flex items-center gap-0.5">
            {i > 0 && <IconChevronRight size={12} />}
            <span
              className={
                i === breadcrumb.length - 1
                  ? "flex items-center gap-1.5 text-[#cccccc]"
                  : "rounded-[3px] px-1 py-px hover:bg-white/5 hover:text-[#cccccc]"
              }
            >
              {i === breadcrumb.length - 1 && file ? <FileChip kind={file.kind} /> : null}
              {part}
            </span>
          </span>
        ))}
      </nav>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          {activeId === WELCOME_ID ? (
            <WelcomeView onOpenPalette={onOpenPalette} />
          ) : activeId === SETTINGS_ID || !file ? (
            <SettingsView />
          ) : (
            <MeySourceView
              key={file.id}
              language={file.kind === "text" ? "text" : file.kind}
              value={file.content}
              fontSize={13}
              label={file.name}
              className="h-full"
            />
          )}
        </div>
        {file && <Minimap content={file.content} />}
      </div>
    </div>
  );
}
