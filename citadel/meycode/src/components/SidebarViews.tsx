"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  MeyButton,
  MeyEye,
  MeyIcon,
  MeyInput,
  MeyOutline,
  MeyPane,
  MeySelect,
  MeyTextarea,
  MeyTreeView,
  type MeyToastTone,
} from "@meymatrix/ui";
import {
  EXPLORER_TREE,
  FILES,
  OUTLINE_SYMBOLS,
  SETTINGS_ID,
  WELCOME_ID,
  fileById,
  type FileKind,
  type TreeNode,
} from "@/lib/workspace";
import { FILE_CHIP_COLORS, FILE_CHIP_TEXT } from "@/lib/workspace";

/** 16px file-kind chip (TSX/TS/{}/MD/ENV) used in tree, tabs, outline. */
export function FileChip({ kind }: { kind: FileKind }) {
  return (
    <span
      aria-hidden="true"
      className="inline-grid h-4 w-4 flex-none place-items-center rounded-[2px] text-[7px] font-bold tracking-tight"
      style={{ color: FILE_CHIP_COLORS[kind], background: "rgba(255,255,255,0.06)" }}
    >
      {FILE_CHIP_TEXT[kind]}
    </span>
  );
}

interface SidebarProps {
  openFile: (id: string) => void;
  activeFileId: string | null;
  openTabs: string[];
  scmBadge: number;
  onScmBadgeChange: (n: number) => void;
  onToast?: (message: string, tone?: MeyToastTone) => void;
}

function toTreeItems(nodes: TreeNode[]): { id: string; label: string; icon: ReactNode; children?: ReturnType<typeof toTreeItems> }[] {
  return nodes.map((node) => ({
    id: node.id,
    label: node.label,
    icon: node.fileId ? (
      <FileChip kind={fileById(node.fileId)?.kind ?? "text"} />
    ) : (
      <MeyIcon name="folder" size={16} style={{ color: "#7d9cc4" }} />
    ),
    children: node.children ? toTreeItems(node.children) : undefined,
  }));
}

const FILE_TO_NODE_ID: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  const walk = (nodes: TreeNode[]) => {
    for (const n of nodes) {
      if (n.fileId) out[n.fileId] = n.id;
      if (n.children) walk(n.children);
    }
  };
  walk(EXPLORER_TREE);
  return out;
})();

function nodeFileId(id: string): string | undefined {
  const walk = (nodes: TreeNode[]): string | undefined => {
    for (const n of nodes) {
      if (n.id === id) return n.fileId;
      if (n.children) {
        const found = walk(n.children);
        if (found) return found;
      }
    }
    return undefined;
  };
  return walk(EXPLORER_TREE);
}

export function ExplorerView({ openFile, activeFileId, openTabs }: SidebarProps) {
  const outline =
    (activeFileId && OUTLINE_SYMBOLS[activeFileId]?.map((s) => ({ ...s, icon: <span className="text-[#569cd6]">{s.icon}</span> }))) || [];
  return (
    <div className="flex flex-col pb-3">
      <MeyPane
        title="Open Editors"
        defaultCollapsed={false}
        actions={
          <button type="button" aria-label="Open File…" title="Open File…" className="grid size-[22px] place-items-center rounded-[4px] text-[#8b8b8b] hover:bg-white/10 hover:text-white" onClick={() => openFile("src/components/CounterButton.tsx")}>
            <MeyIcon name="plus" size={14} />
          </button>
        }
      >
        <MeyOutline
          label="Open Editors"
          value={activeFileId}
          onSelect={(id) => openFile(id)}
          items={openTabs.map((id) => ({
            id,
            label:
              id === WELCOME_ID
                ? "Welcome"
                : id === SETTINGS_ID
                  ? "Settings"
                  : (fileById(id)?.name ?? id),
            icon:
              id === WELCOME_ID ? (
                <MeyEye element="code" size={14} />
              ) : id === SETTINGS_ID ? (
                <MeyIcon name="gear" size={14} />
              ) : (
                <FileChip kind={fileById(id)?.kind ?? "text"} />
              ),
          }))}
        />
      </MeyPane>
      <MeyPane title="Meymatrix-Site" defaultCollapsed={false}>
        <MeyTreeView
          label="Explorer"
          items={toTreeItems(EXPLORER_TREE)}
          defaultExpanded={["src", "src/components", "src/lib"]}
          value={activeFileId ? (FILE_TO_NODE_ID[activeFileId] ?? null) : null}
          onSelect={(id) => {
            const fileId = nodeFileId(id);
            if (fileId) openFile(fileId);
          }}
        />
      </MeyPane>
      <MeyPane title="Outline" defaultCollapsed={false}>
        {outline.length ? (
          <MeyOutline label="Outline" items={outline} />
        ) : (
          <p className="px-4 py-2 text-[12px] text-[#8b8b8b]">No symbols in this file.</p>
        )}
      </MeyPane>
      <MeyPane title="Timeline" defaultCollapsed>
        <ul className="space-y-1 px-4 py-2 text-[12px] text-[#cccccc]">
          <li>
            <span className="text-[#8b8b8b]">2h ago</span> — Build succeeded
          </li>
          <li>
            <span className="text-[#8b8b8b]">5h ago</span> — Dependencies installed
          </li>
          <li>
            <span className="text-[#8b8b8b]">1d ago</span> — Workspace created
          </li>
        </ul>
      </MeyPane>
    </div>
  );
}

export function SearchView({ openFile }: SidebarProps) {
  const [query, setQuery] = useState("useState");
  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return FILES.flatMap((file) => {
      const lines = file.content.split("\n");
      const hits = lines
        .map((line, i) => ({ line: i + 1, text: line }))
        .filter((h) => h.text.includes(q));
      return hits.length ? [{ file, hits }] : [];
    });
  }, [query]);
  const total = results.reduce((n, r) => n + r.hits.length, 0);

  return (
    <div className="flex flex-col gap-2 px-3 py-2">
      <MeyInput
        aria-label="Search"
        placeholder="Search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <MeyInput aria-label="Replace" placeholder="Replace" />
      <div className="flex items-center gap-1 text-[11px] text-[#8b8b8b]">
        {(["Aa", "ab", ".*"] as const).map((t, i) => (
          <button
            key={t}
            type="button"
            aria-pressed={i === 0}
            title={t === "Aa" ? "Match Case" : t === "ab" ? "Match Whole Word" : "Use Regular Expression"}
            className="rounded-[3px] border border-transparent px-1.5 py-0.5 font-mono hover:bg-white/10 aria-pressed:border-[#4a4d52] aria-pressed:bg-white/10 aria-pressed:text-[#cccccc]"
          >
            {t}
          </button>
        ))}
        <span className="pl-1">Files to include/exclude</span>
      </div>
      <p className="text-[11px] text-[#8b8b8b]">
        {query.trim() ? `${total} result${total === 1 ? "" : "s"} in ${results.length} file${results.length === 1 ? "" : "s"}` : "Type to search the workspace."}
      </p>
      <MeyTreeView
        label="Search Results"
        items={results.map(({ file, hits }) => ({
          id: `r-${file.id}`,
          label: `${file.name} — ${hits.length}`,
          icon: <FileChip kind={file.kind} />,
          children: hits.map((h) => ({
            id: `r-${file.id}-${h.line}`,
            label: `${h.line}: ${h.text.trim().slice(0, 44)}`,
          })),
        }))}
        defaultExpanded={results.map((r) => `r-${r.file.id}`)}
        onSelect={(id) => {
          const hit = results.find((r) => id === `r-${r.file.id}` || id.startsWith(`r-${r.file.id}-`));
          if (hit) openFile(hit.file.id);
        }}
      />
    </div>
  );
}

interface ChangeRow {
  path: string;
  status: "M" | "A";
}

const INITIAL_CHANGES: ChangeRow[] = [
  { path: "src/App.tsx", status: "M" },
  { path: "src/lib/api.ts", status: "M" },
  { path: "src/components/CounterButton.tsx", status: "A" },
  { path: "package.json", status: "M" },
];

export function ScmView({ onScmBadgeChange }: SidebarProps) {
  const [message, setMessage] = useState("");
  const [changes, setChanges] = useState<ChangeRow[]>(INITIAL_CHANGES);
  const [lastCommit, setLastCommit] = useState<string | null>(null);

  const commit = () => {
    if (!message.trim()) return;
    setLastCommit(message.trim());
    setChanges([]);
    setMessage("");
    onScmBadgeChange(0);
  };

  return (
    <div className="flex flex-col gap-3 px-3 py-2">
      <MeyTextarea
        aria-label="Commit message"
        placeholder="Message (Ctrl+Enter to commit on branch 'main')"
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") commit();
        }}
      />
      <MeyButton variant="default" disabled={!message.trim()} onClick={commit} className="w-full">
        Commit
      </MeyButton>
      <div>
        <p className="flex items-center justify-between py-1 text-[11px] tracking-wide text-[#cccccc] uppercase">
          Changes <span className="text-[#8b8b8b]">{changes.length}</span>
        </p>
        {changes.length === 0 ? (
          <p className="px-1 py-2 text-[12px] text-[#8b8b8b]">
            {lastCommit ? `No changes. Committed “${lastCommit}”.` : "No changes."}
          </p>
        ) : (
          <ul className="space-y-0.5">
            {changes.map((c) => (
              <li key={c.path} className="flex items-center gap-2 rounded-[3px] px-1.5 py-[3px] text-[13px] text-[#cccccc] hover:bg-white/5">
                <span
                  aria-hidden="true"
                  className={c.status === "M" ? "w-4 text-center font-semibold text-[#e2c08d]" : "w-4 text-center font-semibold text-[#89d185]"}
                >
                  {c.status}
                </span>
                <span className="truncate">{c.path}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="py-1 text-[11px] tracking-wide text-[#cccccc] uppercase">Staged Changes</p>
        <p className="px-1 py-1 text-[12px] text-[#8b8b8b]">No staged changes.</p>
      </div>
    </div>
  );
}

export function DebugView(_props: SidebarProps) {
  const [config, setConfig] = useState("launch");
  return (
    <div className="flex flex-col gap-3 px-3 py-2">
      <div className="flex items-center gap-1.5">
        <MeySelect
          aria-label="Run configuration"
          value={config}
          onChange={(e) => setConfig(e.target.value)}
          className="min-w-0 flex-1"
        >
          <option value="launch">Launch Program</option>
          <option value="attach">Attach to Chrome</option>
        </MeySelect>
        <MeyButton variant="default" size="sm" aria-label="Start debugging" title="Start Debugging (F5)" className="!bg-[#388a34] !text-white">
          ▶
        </MeyButton>
      </div>
      <MeyPane title="Variables" defaultCollapsed={false}>
        <MeyOutline
          label="Variables"
          items={[
            { id: "v-port", label: "port — 3115" },
            { id: "v-mode", label: "mode — development" },
            { id: "v-open", label: "openTabs — 3" },
          ]}
        />
      </MeyPane>
      <MeyPane title="Watch" defaultCollapsed={false}>
        <p className="px-4 py-2 text-[12px] text-[#8b8b8b]">No expressions configured.</p>
      </MeyPane>
      <MeyPane title="Call Stack" defaultCollapsed={false}>
        <MeyOutline
          label="Call Stack"
          items={[{ id: "cs-main", label: "App — App.tsx:8" }]}
        />
      </MeyPane>
      <MeyPane title="Breakpoints" defaultCollapsed={false}>
        <ul className="px-4 py-2 text-[12px] text-[#cccccc]">
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block size-2 rounded-full bg-[#e2c08d]" />
            api.ts:14
          </li>
        </ul>
      </MeyPane>
    </div>
  );
}

const EXTENSIONS = [
  { id: "prism", name: "Prism Lint", publisher: "orbitlabs", downloads: "2.1M", rating: "4.8", size: "1.2k", desc: "Instant lint diagnostics for TypeScript workspace files.", chip: "PL", color: "#569cd6" },
  { id: "orbit", name: "Orbit Git", publisher: "orbital", downloads: "840k", rating: "4.6", size: "902", desc: "Blame, history and graph views for your repositories.", chip: "OG", color: "#89d185" },
  { id: "echo", name: "Echo REST", publisher: "echoworks", downloads: "310k", rating: "4.4", size: "455", desc: "Send requests from .http files without leaving the editor.", chip: "ER", color: "#e2c08d" },
  { id: "caret", name: "Caret Themes", publisher: "caretco", downloads: "96k", rating: "4.9", size: "188", desc: "A family of calm, high-contrast editor themes.", chip: "CT", color: "#ce9178" },
] as const;

export function ExtensionsView(_props: SidebarProps) {
  const [query, setQuery] = useState("");
  const [installed, setInstalled] = useState<Set<string>>(new Set(["caret"]));
  const shown = EXTENSIONS.filter((e) => e.name.toLowerCase().includes(query.toLowerCase()));

  const toggle = (id: string) =>
    setInstalled((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="flex flex-col gap-2 px-3 py-2">
      <MeyInput
        aria-label="Search extensions"
        placeholder="Search Extensions in Marketplace"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="flex flex-col">
        {shown.map((ext) => (
          <li key={ext.id} className="flex gap-2.5 border-b border-[#2b2b2b] py-2.5">
            <span
              aria-hidden="true"
              className="grid size-9 flex-none place-items-center rounded-[4px] bg-white/5 text-[11px] font-bold"
              style={{ color: ext.color }}
            >
              {ext.chip}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] text-[#cccccc]">
                {ext.name}{" "}
                <span className="text-[11px] text-[#8b8b8b]">
                  {ext.publisher} · {ext.downloads}
                </span>
              </p>
              <p className="line-clamp-2 text-[12px] text-[#8b8b8b]">{ext.desc}</p>
              <p className="text-[11px] text-[#8b8b8b]">
                <span aria-label={`Rated ${ext.rating}`}>★★★★★</span> {ext.rating} ({ext.size})
              </p>
            </div>
            {installed.has(ext.id) ? (
              <MeyButton variant="ghost" size="sm" onClick={() => toggle(ext.id)} aria-label={`Uninstall ${ext.name}`}>
                Installed
              </MeyButton>
            ) : (
              <MeyButton variant="default" size="sm" onClick={() => toggle(ext.id)} aria-label={`Install ${ext.name}`}>
                Install
              </MeyButton>
            )}
          </li>
        ))}
        {shown.length === 0 && (
          <li className="flex items-center gap-2 py-3 text-[12px] text-[#8b8b8b]">
            <MeyIcon name="search" size={14} /> No extensions match “{query}”.
          </li>
        )}
      </ul>
      <p className="flex items-center gap-1.5 pt-1 text-[11px] text-[#8b8b8b]">
        <MeyIcon name="plus" size={12} /> Marketplace results are sample data.
      </p>
    </div>
  );
}
