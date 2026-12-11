"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MeyIcon, MeyWordmark, type MeyModelOption } from "@meymatrix/ui";
import {
  createSession, getVcs, listAgents, listCommands, listModels, listProjects, listProviders,
  loadOr, loadPrefs, promptSession, runSessionCommand,
  type AgentInfo, type CommandInfo, type ModelInfo, type ProjectInfo, type ProviderInfo,
} from "@/lib/opencode";
import { FIXTURE_AGENTS, FIXTURE_COMMANDS, FIXTURE_MODELS, FIXTURE_PROJECTS, FIXTURE_PROVIDERS } from "@/lib/fixtures";
import { SessionComposer, type ComposerAttachment } from "@/components/SessionComposer";

function baseName(path?: string) {
  return path?.split("/").filter(Boolean).pop() ?? "";
}

export default function NewSessionPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectInfo[]>(FIXTURE_PROJECTS);
  const [projectId, setProjectId] = useState<string>(FIXTURE_PROJECTS[0].id);
  const [branch, setBranch] = useState<string>("master");
  const [providers, setProviders] = useState<ProviderInfo[]>(FIXTURE_PROVIDERS);
  const [models, setModels] = useState<ModelInfo[]>(FIXTURE_MODELS);
  const [agents, setAgents] = useState<AgentInfo[]>(FIXTURE_AGENTS);
  const [commands, setCommands] = useState<CommandInfo[]>(FIXTURE_COMMANDS);
  const [agent, setAgent] = useState<string>("build");
  const [model, setModel] = useState<MeyModelOption | undefined>(undefined);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const prefs = useMemo(() => loadPrefs(), []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [projs, prov, mods, ags, cmds] = await Promise.all([
        loadOr(() => listProjects(), FIXTURE_PROJECTS),
        loadOr(() => listProviders(), FIXTURE_PROVIDERS),
        loadOr(() => listModels("/mey"), FIXTURE_MODELS),
        loadOr(() => listAgents(), FIXTURE_AGENTS),
        loadOr(() => listCommands(), FIXTURE_COMMANDS),
      ]);
      if (!alive) return;
      setProjects(projs.data);
      if (projs.data[0]) setProjectId(projs.data[0].id);
      setProviders(prov.data);
      setModels(mods.data);
      setAgents(ags.data);
      setCommands(cmds.data);
      setLive(projs.live);
      const dir = projs.data[0]?.canonical ?? "/mey";
      try {
        const vcs = await getVcs(dir);
        if (alive && vcs.branch?.current) setBranch(vcs.branch.current);
      } catch { /* fixture branch stays */ }
    })();
    return () => { alive = false; };
  }, []);

  const project = projects.find((p) => p.id === projectId) ?? projects[0];
  const providerName = (pid?: string) => providers.find((p) => p.id === pid)?.name ?? pid ?? "";
  const modelOptions: MeyModelOption[] = models.map((m) => ({
    id: m.modelID ?? m.id, name: m.name, providerID: m.providerID, providerName: providerName(m.providerID),
  }));
  const currentModel = model ?? modelOptions[0];

  const send = async (text: string, attachments: ComposerAttachment[]) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setError(null);
    setBusy(true);
    try {
      if (!live) {
        const sid = `demo-ses-${Date.now()}`;
        window.dispatchEvent(new CustomEvent("meyprompt:open-tab", { detail: { id: sid, title: trimmed.slice(0, 48) } }));
        router.push(`/session/${sid}`);
        return;
      }
      const created = await createSession({
        agent,
        model: currentModel ? { id: currentModel.id, providerID: currentModel.providerID } : undefined,
        location: project ? { directory: project.canonical } : undefined,
      });
      const slash = trimmed.match(/^\/([a-z][\w-]*)\s*(.*)$/s);
      const command = slash ? commands.find((c) => c.name === slash[1]) : undefined;
      const files = attachments.filter((a) => a.dataUrl).map((a) => ({ uri: a.dataUrl as string, name: a.label }));
      if (command && slash) {
        await runSessionCommand(created.id, command.name, slash[2] ?? "");
      } else {
        await promptSession(created.id, { text: trimmed, files: files.length ? files : undefined, delivery: prefs.followUpBehavior });
      }
      window.dispatchEvent(new CustomEvent("meyprompt:open-tab", { detail: { id: created.id, title: created.title || trimmed.slice(0, 48) } }));
      router.push(`/session/${created.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <div className="oc-scroll">
      <div style={{ minHeight: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "48px 20px" }}>
        <div aria-hidden="true" style={{ opacity: 0.16, fontSize: 46, transform: "scale(1.7)", transformOrigin: "center", marginBottom: 72, pointerEvents: "none" }}>
          <MeyWordmark element="prompt" name="Prompt" />
        </div>
        <div style={{ width: "min(720px, 100%)" }}>
          {error && (
            <div role="alert" style={{ border: "1px solid var(--mey-danger)", borderRadius: 10, padding: "8px 12px", fontSize: 12.5, color: "var(--mey-danger)", marginBottom: 12 }}>
              {error}
            </div>
          )}
          <SessionComposer
            busy={busy}
            placeholder="Ask anything, / for commands, @ for context…"
            onSend={(text, atts) => void send(text, atts)}
            agents={agents}
            agent={agent}
            showAgent={prefs.showAgent}
            onAgentChange={setAgent}
            models={modelOptions}
            modelValue={currentModel?.id}
            onModelChange={(m) => setModel(m)}
            commands={commands}
            atItems={agents.filter((a) => a.mode === "subagent").map((a) => ({ id: a.id, label: a.id, description: a.description }))}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 12, fontSize: 12.5 }}>
            <div style={{ position: "relative" }}>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={projectOpen}
                onClick={() => setProjectOpen((o) => !o)}
                style={{ display: "inline-flex", alignItems: "center", gap: 7, background: "none", border: 0, color: "var(--mey-text)", font: "inherit", cursor: "pointer", padding: "4px 6px", borderRadius: 8 }}
              >
                <span className="oc-topbar__chip" aria-hidden="true">{baseName(project?.canonical).charAt(0).toUpperCase() || "M"}</span>
                {baseName(project?.canonical) || "Project"} <span aria-hidden="true">⌄</span>
              </button>
              {projectOpen && (
                <div style={{ position: "absolute", left: 0, top: "calc(100% + 6px)", zIndex: 40, minWidth: 220, background: "var(--mey-overlay, var(--mey-surface))", border: "1px solid var(--mey-line-strong)", borderRadius: 10, padding: 4, boxShadow: "var(--mey-shadow)" }} role="listbox" aria-label="Project">
                  {projects.map((p) => (
                    <button key={p.id} type="button" className="oc-settings-nav-item" onClick={async () => {
                      setProjectId(p.id);
                      setProjectOpen(false);
                      try { const vcs = await getVcs(p.canonical); if (vcs.branch?.current) setBranch(vcs.branch.current); } catch { /* keep branch */ }
                    }}>
                      <span className="oc-topbar__chip" aria-hidden="true">{baseName(p.canonical).charAt(0).toUpperCase()}</span>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.canonical}</span>
                      {p.id === projectId ? " ✓" : ""}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--mey-text-muted)" }}>
              <MeyIcon name="branch" size={13} /> {branch}
              <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 4, background: "var(--mey-accent)", display: "inline-block" }} />
            </span>
            <span className="oc-muted" style={{ marginLeft: "auto", fontFamily: "var(--mey-font-mono, ui-monospace, monospace)", fontSize: 12 }}>
              {project?.canonical ?? ""}
            </span>
          </div>
          {!live && (
            <p className="oc-muted" style={{ fontSize: 12, marginTop: 14 }}>
              Demo mode — sending opens a sample session. Connect your server in Settings · Server.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
