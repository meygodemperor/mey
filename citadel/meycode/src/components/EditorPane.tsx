"use client";

import { useMemo, useState } from "react";
import {
  MeyBreadcrumb,
  MeyButton,
  MeyEditorTabs,
  MeyEye,
  MeyIcon,
  MeyInput,
  MeyKbdSequence,
  MeyMinimap,
  MeySelect,
  MeySettingRow,
  MeySourceView,
  MeySwitch,
} from "@meymatrix/ui";
import { SETTINGS_ID, WELCOME_ID, fileById } from "@/lib/workspace";
import { FileChip } from "./SidebarViews";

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
  if (id === SETTINGS_ID) return <MeyIcon name="gear" size={14} />;
  const file = fileById(id);
  return file ? <FileChip kind={file.kind} /> : null;
}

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
              <span className="text-[#8b8b8b]">
                <MeyKbdSequence keys={keys} />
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
            <MeySettingRow key={row.id} label={row.label} description={row.detail}>
              <MeySwitch
                id={`setting-${row.id}`}
                aria-label={row.label}
                checked={switches[row.id]}
                onCheckedChange={(v) => setSwitches((s) => ({ ...s, [row.id]: v }))}
              />
            </MeySettingRow>
          ))}
          <MeySettingRow label="Editor: Font Size" description="Controls the font size in pixels.">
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
          </MeySettingRow>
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

  const [activeLine, setActiveLine] = useState<number | undefined>(undefined);
  const lineCount = file ? file.content.split("\n").length : 1;
  const viewport = {
    start: Math.max(0, ((activeLine ?? 1) - 1) / lineCount - 0.12),
    end: Math.min(1, Math.max(0, ((activeLine ?? 1) - 1) / lineCount - 0.12) + 0.35),
  };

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
            <MeyIcon name="split" size={15} />
          </MeyButton>
        </div>
      </div>

      <MeyBreadcrumb
        items={breadcrumb.map((part, i) => ({
          id: `${activeId}:${i}`,
          label: part,
          icon: i === breadcrumb.length - 1 && file ? <FileChip kind={file.kind} /> : undefined,
        }))}
      />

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
              activeLine={activeLine}
              onLineActivate={(n) => setActiveLine(n)}
            />
          )}
        </div>
        {file && (
          <MeyMinimap
            content={file.content}
            viewport={viewport}
            onSeek={(ratio) => setActiveLine(Math.min(lineCount, Math.floor(ratio * lineCount) + 1))}
            className="hidden lg:block"
          />
        )}
      </div>
    </div>
  );
}
