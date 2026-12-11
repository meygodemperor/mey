"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MeyActivityBar,
  MeyStatusBar,
  MeyWorkbench,
} from "@meymatrix/ui";
import { SETTINGS_ID, WELCOME_ID, fileById } from "@/lib/workspace";
import { TitleBar } from "./TitleBar";
import {
  DebugView,
  ExplorerView,
  ExtensionsView,
  ScmView,
  SearchView,
} from "./SidebarViews";
import { EditorPane } from "./EditorPane";
import { Panel, type PanelTab } from "./Panel";
import { CommandPalette } from "./CommandPalette";
import {
  IconAccount,
  IconEllipsis,
  IconBell,
  IconBranch,
  IconCheck,
  IconError,
  IconExtensions,
  IconFiles,
  IconGear,
  IconRun,
  IconSearch,
  IconSourceControl,
  IconSync,
  IconWarn,
} from "./icons";

type ViewId = "explorer" | "search" | "scm" | "debug" | "extensions";

const VIEW_LABELS: Record<ViewId, string> = {
  explorer: "Explorer",
  search: "Search",
  scm: "Source Control",
  debug: "Run and Debug",
  extensions: "Extensions",
};

/**
 * Workbench — the MeyCode editor frame (loop round 7 recreation of
 * vscode.dev's opened-folder editor). Composes the kit workbench
 * family: MeyActivityBar + MeyWorkbench (sidebar/center/panel panes)
 * + MeyStatusBar, with MeyEditorTabs/MeySourceView in the center and
 * the five activity-bar views in the sidebar. Front-end only.
 */
export function Workbench() {
  const [view, setView] = useState<ViewId>("explorer");
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [panelVisible, setPanelVisible] = useState(true);
  const [panelTab, setPanelTab] = useState<PanelTab>("problems");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [scmBadge, setScmBadge] = useState(4);

  const [openTabs, setOpenTabs] = useState<string[]>([WELCOME_ID, "src/App.tsx", "src/lib/api.ts"]);
  const [activeId, setActiveId] = useState<string>("src/App.tsx");
  const [dirtyIds] = useState<Set<string>>(() => new Set(["src/lib/api.ts"]));

  const openFile = useCallback((id: string) => {
    setOpenTabs((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setActiveId(id);
  }, []);

  const openSpecial = useCallback((id: string) => {
    setOpenTabs((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setActiveId(id);
  }, []);

  const closeTab = useCallback(
    (id: string) => {
      setOpenTabs((prev) => {
        const next = prev.filter((t) => t !== id);
        if (activeId === id && next.length) setActiveId(next[next.length - 1]);
        return next.length ? next : [WELCOME_ID];
      });
    },
    [activeId],
  );

  const selectView = useCallback(
    (id: string) => {
      const next = id as ViewId;
      if (next === view) setSidebarVisible((v) => !v);
      else {
        setView(next);
        setSidebarVisible(true);
      }
    },
    [view],
  );

  const toggleSidebar = useCallback(() => setSidebarVisible((v) => !v), []);
  const togglePanel = useCallback(() => setPanelVisible((v) => !v), []);
  const showTerminal = useCallback(() => {
    setPanelTab("terminal");
    setPanelVisible(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.shiftKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (mod && e.key === "`") {
        e.preventDefault();
        showTerminal();
      } else if (mod && e.key.toLowerCase() === "j") {
        e.preventDefault();
        togglePanel();
      } else if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleSidebar();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setView("search");
        setSidebarVisible(true);
      } else if (mod && e.key === ",") {
        e.preventDefault();
        openSpecial(SETTINGS_ID);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showTerminal, togglePanel, toggleSidebar, openSpecial]);

  const sidebarProps = {
    openFile,
    activeFileId: fileById(activeId) ? activeId : null,
    openTabs,
    scmBadge,
    onScmBadgeChange: setScmBadge,
  };

  const activeFile = fileById(activeId);
  const lineCount = activeFile ? activeFile.content.split("\n").length : 0;

  return (
    <div className="flex h-full flex-col bg-[#1e1e1e]" data-meycode-workbench>
      <TitleBar
        sidebarVisible={sidebarVisible}
        panelVisible={panelVisible}
        onToggleSidebar={toggleSidebar}
        onTogglePanel={togglePanel}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenSettings={() => openSpecial(SETTINGS_ID)}
      />

      <div className="flex min-h-0 flex-1">
        <MeyActivityBar
          value={view}
          onChange={selectView}
          items={[
            { id: "explorer", label: "Explorer (Ctrl+Shift+E)", icon: <IconFiles /> },
            { id: "search", label: "Search (Ctrl+Shift+F)", icon: <IconSearch /> },
            { id: "scm", label: "Source Control (Ctrl+Shift+G)", icon: <IconSourceControl />, badge: scmBadge > 0 ? scmBadge : undefined },
            { id: "debug", label: "Run and Debug (Ctrl+Shift+D)", icon: <IconRun /> },
            { id: "extensions", label: "Extensions (Ctrl+Shift+X)", icon: <IconExtensions /> },
          ]}
          footer={
            <>
              <button
                type="button"
                aria-label="Accounts"
                title="Accounts"
                className="grid size-12 place-items-center text-[#8b8b8b] opacity-70 hover:text-white hover:opacity-100"
              >
                <IconAccount size={24} />
              </button>
              <button
                type="button"
                aria-label="Manage"
                title="Manage"
                onClick={() => openSpecial(SETTINGS_ID)}
                className="grid size-12 place-items-center text-[#8b8b8b] opacity-70 hover:text-white hover:opacity-100"
              >
                <IconGear size={24} />
              </button>
            </>
          }
        />

        <MeyWorkbench
          className="min-w-0 flex-1"
          leftWidth={300}
          bottomHeight={202}
          left={
            sidebarVisible
              ? {
                  title: VIEW_LABELS[view],
                  actions: (
                    <button
                      type="button"
                      aria-label="Views and More Actions…"
                      title="Views and More Actions…"
                      className="grid size-[22px] place-items-center rounded-[4px] text-[#8b8b8b] hover:bg-white/10 hover:text-white"
                    >
                      <IconEllipsis size={16} />
                    </button>
                  ),
                  children: renderView(view, sidebarProps),
                }
              : undefined
          }
          center={{
            bare: true,
            scroll: false,
            children: (
              <EditorPane
                openTabs={openTabs}
                activeId={activeId}
                dirtyIds={dirtyIds}
                onSelect={setActiveId}
                onClose={closeTab}
                onOpenPalette={() => setPaletteOpen(true)}
              />
            ),
          }}
          bottom={
            panelVisible
              ? {
                  bare: true,
                  scroll: false,
                  children: (
                    <Panel
                      tab={panelTab}
                      onTabChange={setPanelTab}
                      onClose={() => setPanelVisible(false)}
                      openFile={openFile}
                    />
                  ),
                }
              : undefined
          }
        />
      </div>

      <MeyStatusBar
        left={
          <>
            <span className="mey-statusbar__item" title="Open Remote Window">&gt;&lt;</span>
            <button type="button" className="mey-statusbar__item" title="meymatrix-site (Git) — main*, checkout branch">
              <IconBranch /> main*
            </button>
            <button type="button" className="mey-statusbar__item" title="Sync Changes" onClick={() => setScmBadge(0)}>
              <IconSync />
            </button>
            <button
              type="button"
              className="mey-statusbar__item"
              title="Problems: 1 error, 2 warnings"
              onClick={() => {
                setPanelTab("problems");
                setPanelVisible(true);
              }}
            >
              <IconError /> 1 <IconWarn /> 2
            </button>
          </>
        }
        right={
          <>
            <span className="mey-statusbar__item">{activeFile ? `Ln ${lineCount}, Col 1` : ""}</span>
            <span className="mey-statusbar__item">Spaces: 2</span>
            <span className="mey-statusbar__item">UTF-8</span>
            <span className="mey-statusbar__item">LF</span>
            <button type="button" className="mey-statusbar__item" title="Select Language Mode">
              {activeFile?.languageLabel ?? "Plain Text"}
            </button>
            <span className="mey-statusbar__item" title="Formatter: Ready">
              <IconCheck size={12} /> Prettier
            </span>
            <button
              type="button"
              className="mey-statusbar__item"
              aria-label="Notifications"
              title="Notifications"
              onClick={() => {
                setPanelTab("output");
                setPanelVisible(true);
              }}
            >
              <IconBell />
            </button>
          </>
        }
      />

      {paletteOpen && (
        <CommandPalette
          onClose={() => setPaletteOpen(false)}
          openFile={openFile}
          openSpecial={openSpecial}
          toggleSidebar={toggleSidebar}
          togglePanel={togglePanel}
          showTerminal={showTerminal}
        />
      )}
    </div>
  );
}

function renderView(view: ViewId, props: Parameters<typeof ExplorerView>[0]) {
  switch (view) {
    case "explorer":
      return <ExplorerView {...props} />;
    case "search":
      return <SearchView {...props} />;
    case "scm":
      return <ScmView {...props} />;
    case "debug":
      return <DebugView {...props} />;
    case "extensions":
      return <ExtensionsView {...props} />;
  }
}
