"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { MeyButton, MeyConsole, MeySourceView, MeyTabs, MeyTabsContent, MeyTabsList, MeyTabsTrigger } from "@meymatrix/ui";
import { IconChevronDown, IconPlus, IconTrash, IconX } from "./icons";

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

function TerminalView() {
  const [lines, setLines] = useState<string[]>([...TERMINAL_BANNER]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  const submit = () => {
    const out = runCommand(input);
    setLines((prev) => {
      const next = input.trim() ? [...prev, `➜  meymatrix-site  ${input}`] : prev;
      if (out[0] === "__CLEAR__") return [];
      return [...next, ...out];
    });
    setInput("");
  };

  return (
    <div ref={scrollRef} className="h-full overflow-auto font-mono text-[12.5px] leading-[1.5]">
      <div className="px-3 pt-2 whitespace-pre-wrap">
        {lines.map((line, i) => (
          <div key={i} className="text-[#cccccc]">
            {line || "\u00a0"}
          </div>
        ))}
      </div>
      <form
        className="flex items-center gap-2 px-3 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <span aria-hidden="true" className="text-[#3794ff]">
          ➜
        </span>
        <input
          aria-label="Terminal input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-w-0 flex-1 bg-transparent font-mono text-[12.5px] text-[#cccccc] outline-none placeholder:text-[#5a5a5a]"
          placeholder="type a command…"
          autoComplete="off"
          spellCheck={false}
        />
      </form>
    </div>
  );
}

export function Panel({ tab, onTabChange, onClose, openFile }: PanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[35px] flex-none items-center gap-1 pr-2 pl-3">
        <MeyTabs
          value={tab}
          onValueChange={(v) => onTabChange(v as PanelTab)}
          className="min-w-0 flex-1"
          cssVars={{
            "--mey-tabs-bg": "transparent",
            "--mey-tabs-line": "transparent",
            "--mey-tabs-active": "#cccccc",
            "--mey-tabs-active-bg": "transparent",
            "--mey-tabs-active-line": "transparent",
            "--mey-tabs-ink": "#8b8b8b",
            "--mey-tabs-ink-hover": "#cccccc",
          } as CSSProperties}
        >
          <MeyTabsList className="gap-1 border-0 bg-transparent p-0 shadow-none">
            <MeyTabsTrigger value="problems" className="border-0 bg-transparent px-2 py-1 shadow-none data-[state=active]:shadow-[inset_0_-1px_0_0_#cccccc]">
              Problems
            </MeyTabsTrigger>
            <MeyTabsTrigger value="output" className="border-0 bg-transparent px-2 py-1 shadow-none data-[state=active]:shadow-[inset_0_-1px_0_0_#cccccc]">
              Output
            </MeyTabsTrigger>
            <MeyTabsTrigger value="terminal" className="border-0 bg-transparent px-2 py-1 shadow-none data-[state=active]:shadow-[inset_0_-1px_0_0_#cccccc]">
              Terminal
            </MeyTabsTrigger>
          </MeyTabsList>
          <MeyTabsContent value="problems" className="hidden" />
          <MeyTabsContent value="output" className="hidden" />
          <MeyTabsContent value="terminal" className="hidden" />
        </MeyTabs>
        <div className="flex items-center gap-0.5">
          <MeyButton variant="ghost" size="sm" aria-label="New Terminal" title="New Terminal (Ctrl+Shift+`)" className="!px-1 text-[#8b8b8b]">
            <IconPlus size={15} />
          </MeyButton>
          <MeyButton variant="ghost" size="sm" aria-label="Kill Terminal" title="Kill Terminal" className="!px-1 text-[#8b8b8b]">
            <IconTrash size={15} />
          </MeyButton>
          <MeyButton variant="ghost" size="sm" aria-label="Minimize Panel" title="Minimize Panel (Ctrl+J)" className="!px-1 text-[#8b8b8b]" onClick={onClose}>
            <IconChevronDown size={15} />
          </MeyButton>
          <MeyButton variant="ghost" size="sm" aria-label="Close Panel" title="Close Panel" className="!px-1 text-[#8b8b8b]" onClick={onClose}>
            <IconX size={15} />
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
        {tab === "terminal" && <TerminalView />}
      </div>
    </div>
  );
}
