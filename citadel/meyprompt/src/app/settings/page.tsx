"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MeyButton, MeyCard, MeyEye, MeyIcon, MeyInput, MeySelect, MeySettingRow, MeySwitch,
  MeyWordmark, useMeyMode, type MeyIconName,
} from "@meymatrix/ui";
import {
  DEFAULT_ENDPOINT, TUNNEL_ENDPOINT, getConfigDocuments, getServerInfo, listModels, listProjects, listProviders,
  listSessions, loadOr, loadPrefs, loadServerSettings, savePrefs, saveServerSettings,
  type MeyPromptPrefs, type ModelInfo, type ProjectInfo, type ProviderInfo, type ServerInfo, type SessionInfo,
} from "@/lib/opencode";
import { FIXTURE_MODELS, FIXTURE_PROJECTS, FIXTURE_PROVIDERS, FIXTURE_SESSIONS } from "@/lib/fixtures";
import { formatNumber } from "@/lib/format";

const TABS: Array<{ id: string; label: string; icon: MeyIconName; subtitle: string }> = [
  { id: "preferences", label: "Preferences", icon: "gear", subtitle: "Customize preferences and theme and default behavior" },
  { id: "appearance", label: "Appearance", icon: "sun", subtitle: "Customize theme and fonts" },
  { id: "notifications", label: "Notifications", icon: "bell", subtitle: "Choose how MeyPrompt tells you things finished" },
  { id: "shortcuts", label: "Shortcuts", icon: "sync", subtitle: "Keyboard shortcuts for the shell and composer" },
  { id: "providers", label: "Providers", icon: "globe", subtitle: "Connect and manage model providers" },
  { id: "models", label: "Models", icon: "lightbulb", subtitle: "Every model the connected server offers" },
  { id: "extensions", label: "Extensions", icon: "extensions", subtitle: "MCP servers declared in your OpenCode config" },
  { id: "projects", label: "Projects", icon: "folder", subtitle: "Directories the server knows about" },
  { id: "worktrees", label: "Worktrees", icon: "branch", subtitle: "Sandbox worktrees attached to projects" },
  { id: "server", label: "Server", icon: "files", subtitle: "The OpenCode server this app talks to" },
  { id: "experimental", label: "Experimental", icon: "flame", subtitle: "Features that may change without notice" },
  { id: "about", label: "About", icon: "account", subtitle: "Version and links" },
];

interface UiPrefs extends MeyPromptPrefs {
  layout: string;
  language: string;
  defaultEnvironment: string;
  timelineDetail: number;
  notifySound: boolean;
  notifyDesktop: boolean;
  reduceMotion: string;
  uiFont: string;
  codeFont: string;
  terminalFont: string;
  autoGrowComposer: boolean;
  experimentalStreaming: boolean;
}

const DEFAULT_UI: UiPrefs = {
  ...loadPrefs(),
  layout: "top-tabs", language: "English", defaultEnvironment: "last-used",
  timelineDetail: 1, notifySound: false, notifyDesktop: true,
  reduceMotion: "System", uiFont: "Inter", codeFont: "JetBrains Mono", terminalFont: "JetBrains Mono",
  autoGrowComposer: true, experimentalStreaming: false,
};

function loadUiPrefs(): UiPrefs {
  if (typeof window === "undefined") return DEFAULT_UI;
  try {
    const raw = localStorage.getItem("meyprompt.settings-ui.v1");
    if (raw) return { ...DEFAULT_UI, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return DEFAULT_UI;
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <MeyCard>
      <div style={{ display: "flex", flexDirection: "column" }}>{children}</div>
    </MeyCard>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 style={{ fontSize: 13.5, fontWeight: 700, margin: "22px 0 10px" }}>{children}</h2>;
}

function SettingsInner() {
  const { mode, supported, setMode } = useMeyMode();
  const [tab, setTab] = useState("preferences");
  const [prefs, setPrefs] = useState<UiPrefs>(DEFAULT_UI);
  const [providers, setProviders] = useState<ProviderInfo[]>(FIXTURE_PROVIDERS);
  const [models, setModels] = useState<ModelInfo[]>(FIXTURE_MODELS);
  const [projects, setProjects] = useState<ProjectInfo[]>(FIXTURE_PROJECTS);
  const [sessions, setSessions] = useState<SessionInfo[]>(FIXTURE_SESSIONS);
  const [info, setInfo] = useState<ServerInfo | null>(null);
  const [mcpServers, setMcpServers] = useState<Array<{ name: string; detail: string }>>([]);
  const [modelQuery, setModelQuery] = useState("");
  const [serverForm, setServerForm] = useState({ endpoint: DEFAULT_ENDPOINT, username: "opencode", password: "" });
  const [testResult, setTestResult] = useState<string | null>(null);
  const [scheme, setScheme] = useState<string>("system");

  useEffect(() => {
    setPrefs(loadUiPrefs());
    setServerForm(loadServerSettings());
    const q = new URLSearchParams(window.location.search).get("tab");
    if (q && TABS.some((t) => t.id === q)) setTab(q);
    const mm = window.matchMedia("(prefers-color-scheme: dark)");
    setScheme(mm.matches ? "dark" : "light");
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [prov, mods, projs, sess, docs] = await Promise.all([
        loadOr(() => listProviders(), FIXTURE_PROVIDERS),
        loadOr(() => listModels("/mey"), FIXTURE_MODELS),
        loadOr(() => listProjects(), FIXTURE_PROJECTS),
        loadOr(() => listSessions({ limit: 300 }), FIXTURE_SESSIONS),
        loadOr(() => getConfigDocuments(), []),
      ]);
      if (!alive) return;
      setProviders(prov.data);
      setModels(mods.data);
      setProjects(projs.data);
      setSessions(sess.data);
      const servers: Array<{ name: string; detail: string }> = [];
      for (const doc of docs.data) {
        const mcp = (doc.info?.mcp ?? {}) as { servers?: Record<string, Record<string, unknown>> };
        for (const [name, cfg] of Object.entries(mcp.servers ?? {})) {
          const detail = typeof cfg.url === "string" ? String(cfg.url) : typeof cfg.command === "string" ? String(cfg.command) : "configured";
          servers.push({ name, detail });
        }
      }
      setMcpServers(servers);
      try { setInfo(await getServerInfo()); } catch { setInfo(null); }
    })();
    return () => { alive = false; };
  }, []);

  const update = useCallback((patch: Partial<UiPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem("meyprompt.settings-ui.v1", JSON.stringify(next)); } catch { /* ignore */ }
      savePrefs({
        followUpBehavior: next.followUpBehavior,
        showAgent: next.showAgent,
        autoAcceptPermissions: next.autoAcceptPermissions,
        wrapLines: next.wrapLines,
        keepSidePanel: next.keepSidePanel,
      });
      return next;
    });
  }, []);

  const applyScheme = (value: string) => {
    setScheme(value);
    if (value === "system") {
      setMode(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    } else if (value === "dark" || value === "light") {
      setMode(value);
    }
  };

  const testConnection = async () => {
    setTestResult("Testing…");
    saveServerSettings(serverForm);
    try {
      const res = await getServerInfo();
      setInfo(res);
      setTestResult(`Connected — OpenCode ${res.version} on ${res.hostname} (pid ${res.pid}).`);
    } catch (e) {
      setTestResult(`Not reachable at ${serverForm.endpoint}. ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const modelGroups = useMemo(() => {
    const q = modelQuery.trim().toLowerCase();
    const filtered = q ? models.filter((m) => `${m.providerID} ${m.name} ${m.id}`.toLowerCase().includes(q)) : models;
    const map = new Map<string, ModelInfo[]>();
    for (const m of filtered) {
      const arr = map.get(m.providerID) ?? [];
      arr.push(m);
      map.set(m.providerID, arr);
    }
    return [...map.entries()];
  }, [models, modelQuery]);

  const sessionCount = useCallback((pid: string) => sessions.filter((s) => s.projectID === pid).length, [sessions]);
  const providerLabel = (pid: string) => providers.find((p) => p.id === pid)?.name ?? pid;

  const active = TABS.find((t) => t.id === tab) ?? TABS[0];

  const kindChip = (p: ProviderInfo) => {
    const a = (p.activation ?? "").toLowerCase();
    if (a.includes("env")) return "Environment";
    if (a.includes("oauth") || a.includes("account")) return "Account";
    if (a.includes("auto") || a.includes("key") || a.includes("api")) return "API key";
    return p.activation || "Connected";
  };

  return (
    <div className="oc-scroll">
      <div className="oc-settings-grid" style={{ display: "grid", gridTemplateColumns: "230px minmax(0, 720px)", gap: 40, justifyContent: "center", padding: "34px 32px 48px" }}>
        <aside>
          <Link href="/" className="oc-session-row" style={{ color: "var(--mey-text-muted)", marginBottom: 18, width: "auto", display: "inline-flex" }}>
            ← Back to app
          </Link>
          <label style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--mey-text-muted)", padding: "0 10px", marginBottom: 12 }}>
            <MeyIcon name="search" size={14} />
            <input aria-label="Search settings" placeholder="Search" style={{ background: "none", border: 0, outline: "none", color: "var(--mey-text)", font: "inherit", flex: 1, minWidth: 0 }} onKeyDown={(e) => {
              const v = (e.target as HTMLInputElement).value.toLowerCase();
              const hit = TABS.find((t) => t.label.toLowerCase().includes(v));
              if (hit && e.key === "Enter") setTab(hit.id);
            }} />
          </label>
          <nav className="oc-settings-navlist" style={{ display: "flex", flexDirection: "column", gap: 1 }} aria-label="Settings">
            {TABS.map((t) => (
              <button key={t.id} type="button" className="oc-settings-nav-item" data-active={tab === t.id || undefined} aria-current={tab === t.id} onClick={() => setTab(t.id)}>
                <MeyIcon name={t.icon} size={15} /> {t.label}
              </button>
            ))}
          </nav>
        </aside>

        <main style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
            <div>
              <h1 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>{active.label}</h1>
              <p className="oc-muted" style={{ margin: "4px 0 0", fontSize: 13 }}>{active.subtitle}</p>
            </div>
            <a href="https://opencode.ai/docs" target="_blank" rel="noreferrer" className="oc-muted" style={{ fontSize: 12.5, flex: "none" }}>
              Help &amp; feedback ↗
            </a>
          </div>

          {tab === "preferences" && (
            <>
              <SectionTitle>General</SectionTitle>
              <Card>
                <MeySettingRow label="Interface layout" description="Choose how you switch between sessions and keep track of what's running">
                  <MeySelect aria-label="Interface layout" value={prefs.layout} onChange={(e) => update({ layout: e.target.value })}>
                    <option value="top-tabs">Top tabs</option>
                    <option value="side-tabs">Side tabs</option>
                    <option value="inbox">Inbox</option>
                  </MeySelect>
                </MeySettingRow>
                <MeySettingRow label="Language" description="Change the display language for MeyPrompt">
                  <MeySelect aria-label="Language" value={prefs.language} onChange={(e) => update({ language: e.target.value })}>
                    <option>English</option>
                  </MeySelect>
                </MeySettingRow>
                <MeySettingRow label="Default environment" description="Choose where new sessions start">
                  <MeySelect aria-label="Default environment" value={prefs.defaultEnvironment} onChange={(e) => update({ defaultEnvironment: e.target.value })}>
                    <option value="last-used">Last used per project</option>
                    <option value="mey">/mey</option>
                  </MeySelect>
                </MeySettingRow>
                <MeySettingRow label="Auto-accept permissions" description="Approve permission requests without asking. Stored preferences only — the server still decides.">
                  <MeySwitch aria-label="Auto-accept permissions" checked={prefs.autoAcceptPermissions} onCheckedChange={(v) => update({ autoAcceptPermissions: v })} />
                </MeySettingRow>
                <MeySettingRow label="Show agent" description="Switch between agents in the composer. When hidden, defaults to the Build agent.">
                  <MeySwitch aria-label="Show agent" checked={prefs.showAgent} onCheckedChange={(v) => update({ showAgent: v })} />
                </MeySettingRow>
                <MeySettingRow label="Follow-up behavior" description="Choose whether to queue follow-ups or steer the current turn. Use Ctrl+Enter to switch.">
                  <MeySelect aria-label="Follow-up behavior" value={prefs.followUpBehavior} onChange={(e) => update({ followUpBehavior: e.target.value as UiPrefs["followUpBehavior"] })}>
                    <option value="steer">Steer</option>
                    <option value="queue">Queue</option>
                  </MeySelect>
                </MeySettingRow>
                <MeySettingRow label="Keep side panel open across sessions" description="Opening or closing it in one session applies to all">
                  <MeySwitch aria-label="Keep side panel open across sessions" checked={prefs.keepSidePanel} onCheckedChange={(v) => update({ keepSidePanel: v })} />
                </MeySettingRow>
                <MeySettingRow label="Wrap lines" description="Wrap long lines in mobile diffs instead of scrolling horizontally">
                  <MeySwitch aria-label="Wrap lines" checked={prefs.wrapLines} onCheckedChange={(v) => update({ wrapLines: v })} />
                </MeySettingRow>
              </Card>
              <SectionTitle>Timeline</SectionTitle>
              <Card>
                <MeySettingRow label="Timeline detail" description="Compact: show subagents separately; group other activity with details collapsed.">
                  <input type="range" min={0} max={2} step={1} value={prefs.timelineDetail} aria-label="Timeline detail" onChange={(e) => update({ timelineDetail: Number(e.target.value) })} style={{ accentColor: "var(--mey-accent)" }} />
                </MeySettingRow>
              </Card>
            </>
          )}

          {tab === "appearance" && (
            <Card>
              <MeySettingRow label="Color scheme" description="Choose whether MeyPrompt follows the system, light, or dark theme">
                <MeySelect aria-label="Color scheme" value={scheme} onChange={(e) => applyScheme(e.target.value)}>
                  <option value="system">System</option>
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </MeySelect>
              </MeySettingRow>
              <MeySettingRow label="Theme" description={<>Customize how MeyPrompt is themed. <a href="https://opencode.ai/docs/themes" target="_blank" rel="noreferrer" style={{ color: "var(--mey-accent)" }}>Learn more</a></>}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <MeyEye element="prompt" size={18} />
                  <strong>Terminal</strong>
                </span>
              </MeySettingRow>
              <MeySettingRow label="UI Font" description="Customize the font used throughout the interface">
                <MeyInput aria-label="UI Font" value={prefs.uiFont} onChange={(e) => update({ uiFont: e.target.value })} placeholder="Inter" />
              </MeySettingRow>
              <MeySettingRow label="Code Font" description="Customize the font used in code blocks">
                <MeyInput aria-label="Code Font" value={prefs.codeFont} onChange={(e) => update({ codeFont: e.target.value })} placeholder="JetBrains Mono" />
              </MeySettingRow>
              <MeySettingRow label="Terminal Font" description="Customize the font used in the terminal">
                <MeyInput aria-label="Terminal Font" value={prefs.terminalFont} onChange={(e) => update({ terminalFont: e.target.value })} placeholder="JetBrains Mono" />
              </MeySettingRow>
              <MeySettingRow label="Reduce motion" description="Reduce animations or match your system">
                <MeySelect aria-label="Reduce motion" value={prefs.reduceMotion} onChange={(e) => update({ reduceMotion: e.target.value })}>
                  <option>System</option>
                  <option>Reduce</option>
                  <option>Full</option>
                </MeySelect>
              </MeySettingRow>
              <MeySettingRow label="Current mode" description={`Mode in effect now (${supported.join(" / ")} available)`}>
                <span style={{ fontWeight: 600, textTransform: "capitalize" }}>{mode}</span>
              </MeySettingRow>
            </Card>
          )}

          {tab === "notifications" && (
            <Card>
              <MeySettingRow label="Play sound when a session finishes" description="A short chime when the agent stops">
                <MeySwitch aria-label="Play sound when a session finishes" checked={prefs.notifySound} onCheckedChange={(v) => update({ notifySound: v })} />
              </MeySettingRow>
              <MeySettingRow label="Desktop notifications" description="Browser notifications for finished sessions and permission requests">
                <MeySwitch aria-label="Desktop notifications" checked={prefs.notifyDesktop} onCheckedChange={(v) => update({ notifyDesktop: v })} />
              </MeySettingRow>
            </Card>
          )}

          {tab === "shortcuts" && (
            <Card>
              {[
                ["⌘K / Ctrl+K", "Command palette — search sessions and jump to settings"],
                ["Enter", "Send the composer message"],
                ["Shift+Enter", "New line in the composer"],
                ["↑ / ↓ in / or @ menu", "Move through commands and mentions"],
                ["Esc in / or @ menu", "Close the menu"],
                ["⌘N (browser may intercept)", "New session — use the + in the tab bar"],
              ].map(([keys, desc]) => (
                <MeySettingRow key={keys} label={keys} description={desc}>
                  <span className="oc-muted" style={{ fontSize: 12 }}>built-in</span>
                </MeySettingRow>
              ))}
            </Card>
          )}

          {tab === "providers" && (
            <>
              <SectionTitle>Connected providers</SectionTitle>
              <Card>
                {providers.map((p) => (
                  <MeySettingRow key={p.id} label={<span>{p.name} <span className="oc-file-chip" style={{ marginLeft: 6 }}>{kindChip(p)}</span></span>}>
                    <span className="oc-muted" style={{ fontSize: 12.5 }}>{p.id}</span>
                  </MeySettingRow>
                ))}
                {providers.length === 0 && <p className="oc-muted" style={{ padding: 14, fontSize: 13 }}>No providers reported by the server.</p>}
              </Card>
              <SectionTitle>Popular providers</SectionTitle>
              <Card>
                {providers.slice(0, 3).map((p) => (
                  <MeySettingRow key={`pop-${p.id}`} label={p.name}>
                    <MeyButton size="sm" variant="secondary" onClick={() => { setModelQuery(p.id); setTab("models"); }}>View models</MeyButton>
                  </MeySettingRow>
                ))}
              </Card>
              <p className="oc-muted" style={{ fontSize: 12.5, marginTop: 12 }}>
                Connect and disconnect providers on the OpenCode server itself; MeyPrompt lists what it reports and uses it for the model picker.
              </p>
            </>
          )}

          {tab === "models" && (
            <>
              <label style={{ display: "flex", alignItems: "center", gap: 8, background: "color-mix(in srgb, var(--mey-text) 7%, transparent)", borderRadius: 10, padding: "9px 12px", marginBottom: 16 }}>
                <MeyIcon name="search" size={14} />
                <input value={modelQuery} onChange={(e) => setModelQuery(e.target.value)} placeholder="Search models" aria-label="Search models" style={{ flex: 1, background: "none", border: 0, outline: "none", color: "var(--mey-text)", font: "inherit" }} />
              </label>
              <p className="oc-muted" style={{ fontSize: 12.5, marginBottom: 10 }}>{formatNumber(models.length)} models available.</p>
              {modelGroups.map(([pid, list]) => (
                <div key={pid} style={{ marginBottom: 18 }}>
                  <SectionTitle>{providerLabel(pid)} <span className="oc-muted" style={{ fontWeight: 400 }}>· {formatNumber(list.length)}</span></SectionTitle>
                  <Card>
                    {list.slice(0, 40).map((m) => (
                      <MeySettingRow key={`${pid}/${m.id}`} label={m.name}>
                        <span className="oc-muted" style={{ fontFamily: "var(--mey-font-mono, ui-monospace, monospace)", fontSize: 12 }}>
                          {m.modelID ?? m.id}{m.limit?.context ? ` · ${formatNumber(m.limit.context)} ctx` : ""}
                        </span>
                      </MeySettingRow>
                    ))}
                    {list.length > 40 && <p className="oc-muted" style={{ padding: "8px 14px", fontSize: 12.5 }}>…and {formatNumber(list.length - 40)} more — search to narrow down.</p>}
                  </Card>
                </div>
              ))}
              {modelGroups.length === 0 && <p className="oc-muted" style={{ fontSize: 13 }}>No models match “{modelQuery}”.</p>}
            </>
          )}

          {tab === "extensions" && (
            <Card>
              {mcpServers.length === 0 ? (
                <p className="oc-muted" style={{ padding: 14, fontSize: 13 }}>
                  No MCP servers declared in the config the server loaded. Declare them under <code>mcp.servers</code> in your OpenCode config and they appear here.
                </p>
              ) : mcpServers.map((s) => (
                <MeySettingRow key={s.name} label={s.name} description={s.detail}>
                  <span className="oc-file-chip">MCP</span>
                </MeySettingRow>
              ))}
            </Card>
          )}

          {tab === "projects" && (
            <Card>
              {projects.map((p) => (
                <MeySettingRow key={p.id} label={p.canonical} description={`${sessionCount(p.id)} sessions${p.vcs ? ` · ${p.vcs}` : ""}`}>
                  <Link href={`/session/new`} className="oc-muted" style={{ fontSize: 12.5 }}>New session</Link>
                </MeySettingRow>
              ))}
              {projects.length === 0 && <p className="oc-muted" style={{ padding: 14, fontSize: 13 }}>No projects reported.</p>}
            </Card>
          )}

          {tab === "worktrees" && (
            <Card>
              {projects.flatMap((p) => (p.sandboxes ?? []).map((s, i) => ({ p, s, i }))).length === 0 ? (
                <p className="oc-muted" style={{ padding: 14, fontSize: 13 }}>
                  No sandbox worktrees attached. Worktrees appear here when a project has sandboxes registered on the server.
                </p>
              ) : projects.flatMap((p) => (p.sandboxes ?? []).map((s, i) => (
                <MeySettingRow key={`${p.id}-${i}`} label={s.directory ?? p.canonical} description={`Sandbox of ${p.canonical}`}>
                  <span className="oc-file-chip">worktree</span>
                </MeySettingRow>
              )))}
            </Card>
          )}

          {tab === "server" && (
            <>
              <Card>
                <MeySettingRow label="Server endpoint" description="Base URL of the OpenCode server. The built-in proxy (/api/oc) connects to MeyAI with server-held credentials; enter a direct URL to override.">
                  <MeyInput aria-label="Server endpoint" value={serverForm.endpoint} onChange={(e) => setServerForm((f) => ({ ...f, endpoint: e.target.value }))} style={{ minWidth: 260 }} />
                </MeySettingRow>
                <MeySettingRow label="Username" description="Basic auth username, if your server password uses one">
                  <MeyInput aria-label="Username" value={serverForm.username} onChange={(e) => setServerForm((f) => ({ ...f, username: e.target.value }))} />
                </MeySettingRow>
                <MeySettingRow label="Password" description="Server password, stored only in this browser. Leave empty to rely on cached tunnel credentials.">
                  <MeyInput aria-label="Password" type="password" value={serverForm.password} onChange={(e) => setServerForm((f) => ({ ...f, password: e.target.value }))} />
                </MeySettingRow>
              </Card>
              <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                <MeyButton onClick={() => void testConnection()}>Test connection</MeyButton>
                <MeyButton variant="secondary" onClick={() => { setServerForm({ endpoint: DEFAULT_ENDPOINT, username: "opencode", password: "" }); saveServerSettings({ endpoint: DEFAULT_ENDPOINT, username: "opencode", password: "" }); setTestResult(`Reset to the built-in proxy (MeyAI). Tunnel direct: ${TUNNEL_ENDPOINT}`); }}>
                  Reset to MeyAI proxy
                </MeyButton>
              </div>
              {testResult && <p style={{ fontSize: 13, marginTop: 12 }}>{testResult}</p>}
              {info && (
                <Card>
                  <MeySettingRow label="Version"><span>{info.version}</span></MeySettingRow>
                  <MeySettingRow label="Hostname"><span>{info.hostname}</span></MeySettingRow>
                  <MeySettingRow label="Server urls"><span style={{ fontFamily: "var(--mey-font-mono, ui-monospace, monospace)", fontSize: 12 }}>{info.urls.join(" · ")}</span></MeySettingRow>
                </Card>
              )}
            </>
          )}

          {tab === "experimental" && (
            <Card>
              <MeySettingRow label="Streaming replies" description="Render tokens as they arrive (the server streams regardless; this only affects local rendering smoothness)">
                <MeySwitch aria-label="Streaming replies" checked={prefs.experimentalStreaming} onCheckedChange={(v) => update({ experimentalStreaming: v })} />
              </MeySettingRow>
              <MeySettingRow label="Autogrowing composer" description="Grow the composer up to its cap as you type">
                <MeySwitch aria-label="Autogrowing composer" checked={prefs.autoGrowComposer} onCheckedChange={(v) => update({ autoGrowComposer: v })} />
              </MeySettingRow>
            </Card>
          )}

          {tab === "about" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <MeyWordmark element="prompt" name="Prompt" />
              <p style={{ fontSize: 13.5, lineHeight: 1.6, maxWidth: 520 }}>
                MeyPrompt is the OpenCode shell rebuilt on the MeyMatrix kit — same sessions, same server, same agent. It talks to your running OpenCode service over its HTTP API; your sessions, models, and tools are the server&apos;s, unchanged.
              </p>
              <Card>
                <MeySettingRow label="Server version"><span>{info?.version ?? "—"}</span></MeySettingRow>
                <MeySettingRow label="Connected server"><span style={{ fontFamily: "var(--mey-font-mono, ui-monospace, monospace)", fontSize: 12 }}>{info?.urls.join(" · ") ?? serverForm.endpoint}</span></MeySettingRow>
                <MeySettingRow label="Sessions on server"><span>{formatNumber(sessions.length)}</span></MeySettingRow>
              </Card>
              <p className="oc-muted" style={{ fontSize: 12.5 }}>
                Built with <a href="https://opencode.ai/docs" target="_blank" rel="noreferrer" style={{ color: "var(--mey-accent)" }}>OpenCode</a> at the other end — this app is a client only.
              </p>
            </div>
          )}
        </main>
      </div>
      <style>{`@media (max-width: 760px) { .oc-settings-grid { grid-template-columns: 1fr !important; padding: 20px 16px 40px !important; gap: 18px !important; } .oc-settings-navlist { flex-direction: row !important; overflow-x: auto; padding-bottom: 6px; } .oc-settings-navlist .oc-settings-nav-item { width: auto; flex: none; } }`}</style>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="oc-scroll"><p className="oc-muted" style={{ padding: 32 }}>Loading settings…</p></div>}>
      <SettingsInner />
    </Suspense>
  );
}
