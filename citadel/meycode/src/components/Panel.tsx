"use client";

import {
  MeyButton,
  MeyConsole,
  MeyIcon,
  MeySourceView,
  MeyTabs,
  MeyTabsContent,
  MeyTabsList,
  MeyTabsTrigger,
  MeyTerminal,
} from "@meymatrix/ui";

export type PanelTab = "problems" | "output" | "terminal";

interface PanelProps {
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  onClose: () => void;
  openFile: (id: string) => void;
}

const OUTPUT_LOG = `[Extension Host] MeyCode recreation booted (sample log).
[Loader] Loading kit components: ActivityBar, Workbench, SourceView…
[Workbench] Sidebar views registered: explorer, search, scm, debug, extensions.
[Terminal] Shell integration activated at /bin/zsh.
[Problems] 0 errors, 2 warnings in meymatrix-site.`;

const TERMINAL_BANNER = [
  "MeyCode sample terminal — type `help` to see commands.",
  "",
] as const;

function runCommand(raw: string): string[] {
  const cmd = raw.trim();
  if (!cmd) return [];
  const [head] = cmd.split(/\s+/);
  switch (head) {
    case "help":
      return ["Available commands: help, clear, ls, echo <text>, pnpm dev, whoami"];
    case "clear":
      return ["__CLEAR__"];
    case "ls":
      return ["README.md  package.json  src/  .env.local"];
    case "echo":
      return [cmd.slice(4).trim()];
    case "whoami":
      return ["you — building with MeyMatrix"];
    case "pnpm":
      if (cmd.includes("dev")) return ["$ vite --port 4310", "  ready in 212 ms", "  ➜  Local:   http://localhost:4310/"];
      return [`${cmd}: nothing to run in this sample terminal.`];
    default:
      return [`zsh: command not found: ${head}`];
  }
}

export function Panel({ tab, onTabChange, onClose, openFile }: PanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[35px] flex-none items-center gap-1 pr-2 pl-3">
        <MeyTabs value={tab} onValueChange={(v) => onTabChange(v as PanelTab)} className="min-w-0 flex-1">
          <MeyTabsList className="gap-1 border-0 bg-transparent p-0 shadow-none">
            <MeyTabsTrigger value="problems">
              Problems
            </MeyTabsTrigger>
            <MeyTabsTrigger value="output">
              Output
            </MeyTabsTrigger>
            <MeyTabsTrigger value="terminal">
              Terminal
            </MeyTabsTrigger>
          </MeyTabsList>
          <MeyTabsContent value="problems" className="hidden" />
          <MeyTabsContent value="output" className="hidden" />
          <MeyTabsContent value="terminal" className="hidden" />
        </MeyTabs>
        <div className="flex items-center gap-0.5">
          <MeyButton variant="ghost" size="sm" aria-label="New Terminal" title="New Terminal (Ctrl+Shift+`)" className="!px-1 text-[#8b8b8b]">
            <MeyIcon name="plus" size={15} />
          </MeyButton>
          <MeyButton variant="ghost" size="sm" aria-label="Kill Terminal" title="Kill Terminal" className="!px-1 text-[#8b8b8b]">
            <MeyIcon name="trash" size={15} />
          </MeyButton>
          <MeyButton variant="ghost" size="sm" aria-label="Minimize Panel" title="Minimize Panel (Ctrl+J)" className="!px-1 text-[#8b8b8b]" onClick={onClose}>
            <MeyIcon name="chevronDown" size={15} />
          </MeyButton>
          <MeyButton variant="ghost" size="sm" aria-label="Close Panel" title="Close Panel" className="!px-1 text-[#8b8b8b]" onClick={onClose}>
            <MeyIcon name="x" size={15} />
          </MeyButton>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {tab === "problems" && (
          <MeyConsole
            label=""
            rows={[
              { id: "p1", severity: "error", message: "Property 'stamp' does not exist on type 'CounterResponse'.", source: "api.ts:21", onOpen: () => openFile("src/lib/api.ts") },
              { id: "p2", severity: "warn", message: "Unexpected any: response is cast without validation.", source: "api.ts:10", onOpen: () => openFile("src/lib/api.ts") },
              { id: "p3", severity: "warn", message: "'useEffect' runs fetch on mount only — add cleanup guard.", source: "App.tsx:16", onOpen: () => openFile("src/App.tsx") },
            ]}
          />
        )}
        {tab === "output" && (
          <MeySourceView language="text" value={OUTPUT_LOG} fontSize={12.5} label="Output" className="h-full" />
        )}
        {tab === "terminal" && (
          <MeyTerminal
            prompt="➜  meymatrix-site"
            initialLines={[...TERMINAL_BANNER]}
            onCommand={(cmd) => runCommand(cmd)}
          />
        )}
      </div>
    </div>
  );
}
