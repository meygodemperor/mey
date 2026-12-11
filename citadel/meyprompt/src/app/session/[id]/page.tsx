"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  MeyButton, MeyDiffView, MeyIcon, MeyQuestionCard, MeyUsageMeter,
  formatCompactCount, type MeyModelOption, type MeyQuestion,
} from "@meymatrix/ui";
import {
  deleteSession, exportSession, getSessionUsage, interruptSession, listAgents, listCommands,
  listForms, listInbox, listMessages, listModels, listPermissions, listProviders, listProjects,
  listSessionDiff, loadOr, loadPrefs, promptSession, removeInboxItem, replyForm, replyPermission,
  runSessionCommand, setSessionAgent, setSessionModel, subscribeEvents, listActiveSessions,
  type AgentInfo, type CommandInfo, type DiffFile, type FormInfo, type ModelInfo, type PermissionRequest,
  type ProjectInfo, type ProviderInfo, type SessionInfo, type SessionMessage, type UsageInfo,
} from "@/lib/opencode";
import {
  FIXTURE_AGENTS, FIXTURE_COMMANDS, FIXTURE_DIFF, FIXTURE_FORMS, FIXTURE_MODELS,
  FIXTURE_PERMISSIONS, FIXTURE_PROVIDERS, FIXTURE_PROJECTS, FIXTURE_USAGE,
  fixtureMessages, fixtureSession,
} from "@/lib/fixtures";
import { formatNumber } from "@/lib/format";
import { Transcript } from "@/components/Transcript";
import { SessionComposer, type ComposerAttachment } from "@/components/SessionComposer";

interface InboxItem { id: string; type?: string; payload?: { text?: string } }

function fmtDate(ts: number) {
  return new Date(ts).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}
function baseName(path?: string) {
  return path?.split("/").filter(Boolean).pop() ?? "";
}
function diffCounts(patch?: string) {
  let add = 0, del = 0;
  for (const line of (patch ?? "").split("\n")) {
    if (line.startsWith("+") && !line.startsWith("+++")) add++;
    else if (line.startsWith("-") && !line.startsWith("---")) del++;
  }
  return { add, del };
}

export default function SessionPage() {
  const params = useParams();
  const id = String(params.id ?? "");
  const router = useRouter();
  const isDemoId = id.startsWith("demo-");

  const [session, setSession] = useState<SessionInfo | null>(() => (isDemoId ? fixtureSession(id) ?? null : null));
  const [messages, setMessages] = useState<SessionMessage[]>(() => (isDemoId ? fixtureMessages(id) : []));
  const [usage, setUsage] = useState<UsageInfo | null>(isDemoId ? FIXTURE_USAGE : null);
  const [providers, setProviders] = useState<ProviderInfo[]>(isDemoId ? FIXTURE_PROVIDERS : []);
  const [models, setModels] = useState<ModelInfo[]>(isDemoId ? FIXTURE_MODELS : []);
  const [agents, setAgents] = useState<AgentInfo[]>(isDemoId ? FIXTURE_AGENTS : []);
  const [commands, setCommands] = useState<CommandInfo[]>(isDemoId ? FIXTURE_COMMANDS : []);
  const [projects, setProjects] = useState<ProjectInfo[]>(isDemoId ? FIXTURE_PROJECTS : []);
  const [diffFiles, setDiffFiles] = useState<DiffFile[]>(isDemoId ? FIXTURE_DIFF : []);
  const [forms, setForms] = useState<FormInfo[]>(isDemoId ? FIXTURE_FORMS : []);
  const [permissions, setPermissions] = useState<PermissionRequest[]>(isDemoId ? FIXTURE_PERMISSIONS : []);
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [running, setRunning] = useState(false);
  const [live, setLive] = useState(!isDemoId);
  const [loaded, setLoaded] = useState(isDemoId);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<"context" | "review" | null>(null);
  const [reviewFile, setReviewFile] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [nearBottom, setNearBottom] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const prefs = useMemo(() => loadPrefs(), []);
  const scrollRef = useRef<HTMLDivElement>(null);

  const providerName = useCallback((pid?: string) => providers.find((p) => p.id === pid)?.name ?? pid ?? "", [providers]);
  const modelOptions: MeyModelOption[] = useMemo(
    () => models.map((m) => ({ id: m.modelID ?? m.id, name: m.name, providerID: m.providerID, providerName: providerName(m.providerID) })),
    [models, providerName],
  );
  const project = useMemo(
    () => projects.find((p) => p.id === session?.projectID) ?? projects.find((p) => p.canonical === session?.location?.directory),
    [projects, session],
  );

  const refresh = useCallback(async () => {
    if (isDemoId) return;
    const [msgs, sess, active, frms, perms, ib] = await Promise.allSettled([
      listMessages(id, { limit: 300 }),
      fetchSessionLive(id),
      listActiveSessions(),
      listForms(id),
      listPermissions(id),
      listInbox(id),
    ]);
    if (msgs.status === "fulfilled") { setMessages(msgs.value); setLive(true); }
    if (sess.status === "fulfilled" && sess.value) setSession(sess.value);
    if (active.status === "fulfilled") setRunning(Boolean(active.value[id]));
    if (frms.status === "fulfilled") setForms(frms.value.filter((f) => f.state?.status !== "answered" && f.state?.status !== "cancelled"));
    if (perms.status === "fulfilled") setPermissions(perms.value);
    if (ib.status === "fulfilled") setInbox(ib.value);
  }, [id, isDemoId]);

  async function fetchSessionLive(sid: string): Promise<SessionInfo | null> {
    const { getSession } = await import("@/lib/opencode");
    return getSession(sid);
  }

  useEffect(() => {
    if (isDemoId) return;
    let alive = true;
    (async () => {
      const [sess, prov, mods, ags, cmds, projs] = await Promise.all([
        loadOr(() => fetchSessionLive(id), fixtureSession(id) ?? ({} as SessionInfo)),
        loadOr(() => listProviders(), FIXTURE_PROVIDERS),
        loadOr(() => listModels("/mey"), FIXTURE_MODELS),
        loadOr(() => listAgents(), FIXTURE_AGENTS),
        loadOr(() => listCommands(), FIXTURE_COMMANDS),
        loadOr(() => listProjects(), FIXTURE_PROJECTS),
      ]);
      if (!alive) return;
      if (sess.data && sess.data.id) setSession(sess.data);
      setLive(sess.live);
      setProviders(prov.data);
      setModels(mods.data);
      setAgents(ags.data);
      setCommands(cmds.data);
      setProjects(projs.data);
      setLoaded(true);
      await refresh();
      const [usg, df] = await Promise.allSettled([getSessionUsage(id), listSessionDiff(id)]);
      if (!alive) return;
      if (usg.status === "fulfilled") setUsage(usg.value);
      if (df.status === "fulfilled") setDiffFiles(df.value);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (isDemoId) return;
    const unsub = subscribeEvents(() => { void refresh(); });
    const timer = setInterval(() => { void refresh(); }, 4000);
    return () => { unsub(); clearInterval(timer); };
  }, [id, isDemoId, refresh]);

  useEffect(() => {
    if (session) {
      window.dispatchEvent(new CustomEvent("meyprompt:open-tab", { detail: { id: session.id, title: session.title || "New session" } }));
    }
  }, [session?.id, session?.title]);

  useEffect(() => {
    if (nearBottom && scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length, nearBottom]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setNearBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 120);
  };

  const usedTokens = usage?.window?.measured ?? usage?.estimatedTotal ?? 0;
  const limitTokens = usage?.window?.limit ?? models.find((m) => m.id === session?.model?.id)?.limit?.context ?? 1_048_576;

  const send = async (text: string, attachments: ComposerAttachment[]) => {
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;
    setError(null);
    const slash = trimmed.match(/^\/([a-z][\w-]*)\s*(.*)$/s);
    const command = slash ? commands.find((c) => c.name === slash[1]) : undefined;
    setSending(true);
    try {
      if (isDemoId || !live) {
        const userMsg: SessionMessage = {
          id: `demo-local-${Date.now()}`, type: "user", time: { created: Date.now() },
          text: trimmed,
          files: attachments.map((a) => ({ name: a.label, mime: a.mime })),
        };
        setMessages((prev) => [...prev, userMsg]);
        window.setTimeout(() => {
          setMessages((prev) => [...prev, {
            id: `demo-local-reply-${Date.now()}`, type: "assistant", time: { created: Date.now() }, agent: session?.agent ?? "build",
            content: [{ type: "text", text: "Demo mode — connect a real OpenCode server in Settings · Server to run this prompt for real." }],
          }]);
        }, 500);
        return;
      }
      if (command && slash) {
        await runSessionCommand(id, command.name, slash[2] ?? "");
      } else {
        const files = attachments.filter((a) => a.dataUrl).map((a) => ({ uri: a.dataUrl as string, name: a.label }));
        await promptSession(id, { text: trimmed, files: files.length ? files : undefined, delivery: prefs.followUpBehavior });
      }
      window.setTimeout(() => void refresh(), 600);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSending(false);
    }
  };

  const stop = async () => {
    if (!live || isDemoId) return;
    try { await interruptSession(id); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    window.setTimeout(() => void refresh(), 400);
  };

  const answerForm = async (form: FormInfo, answers: Record<string, string | string[]>) => {
    const answer: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(answers)) answer[k] = v;
    setForms((prev) => prev.filter((f) => f.id !== form.id));
    if (!live || isDemoId) return;
    try { await replyForm(id, form.id, answer); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };

  const decidePermission = async (req: PermissionRequest, decision: "once" | "always" | "reject") => {
    setPermissions((prev) => prev.filter((p) => p.id !== req.id));
    if (!live || isDemoId) return;
    try { await replyPermission(id, req.id, decision); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };

  const doExport = async () => {
    setMenuOpen(false);
    try {
      const data = await exportSession(id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${id}-export.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };

  const doDelete = async () => {
    setMenuOpen(false);
    if (live && !isDemoId) { try { await deleteSession(id); } catch { /* navigate anyway */ } }
    router.push("/");
  };

  const atItems = useMemo(() => [
    ...agents.filter((a) => a.mode === "subagent").map((a) => ({ id: a.id, label: a.id, description: a.description })),
    ...diffFiles.slice(0, 12).map((d) => ({ id: d.file, label: d.file })),
  ], [agents, diffFiles]);

  const counts = useMemo(() => ({
    messages: messages.length,
    user: messages.filter((m) => m.type === "user").length,
    assistant: messages.filter((m) => m.type === "assistant").length,
  }), [messages]);

  if (!loaded || !session) {
    return <div className="oc-scroll"><p className="oc-muted" style={{ padding: 32 }}>Loading session…</p></div>;
  }

  const title = session.title || "New session";
  const projLabel = baseName(project?.canonical) || baseName(session.location?.directory) || "project";

  return (
    <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
      <main style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", minHeight: 0 }}>
        <header style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", flex: "none" }}>
          <span className="oc-topbar__chip" aria-hidden="true">{projLabel.charAt(0).toUpperCase()}</span>
          <span className="oc-muted">{projLabel}</span>
          <span className="oc-muted" aria-hidden="true">/</span>
          <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
          <div style={{ position: "relative" }}>
            <button type="button" className="oc-topbar__icon" aria-label="More options" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
              <MeyIcon name="ellipsis" size={15} />
            </button>
            {menuOpen && (
              <div style={{ position: "absolute", left: 0, top: "calc(100% + 4px)", zIndex: 40, minWidth: 180, background: "var(--mey-overlay, var(--mey-surface))", border: "1px solid var(--mey-line-strong)", borderRadius: 10, padding: 4, boxShadow: "var(--mey-shadow)" }}>
                <button type="button" className="oc-settings-nav-item" onClick={() => void doExport()}>Export session</button>
                <Link href="/session/new" className="oc-settings-nav-item" style={{ textDecoration: "none" }}>New session</Link>
                <button type="button" className="oc-settings-nav-item" style={{ color: "var(--mey-danger)" }} onClick={() => void doDelete()}>Delete session</button>
              </div>
            )}
          </div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
            {!live && <span className="oc-muted" style={{ fontSize: 11.5 }}>Demo data</span>}
            <MeyUsageMeter used={usedTokens} limit={limitTokens} />
            <button type="button" className="oc-topbar__icon" aria-pressed={panel === "context"} title="Session details" aria-label="Toggle session context" onClick={() => setPanel(panel === "context" ? null : "context")}>
              <MeyIcon name="dot" size={15} />
            </button>
            <button type="button" className="oc-topbar__icon" aria-pressed={panel === "review"} title="Review changes" aria-label="Toggle review" onClick={() => setPanel(panel === "review" ? null : "review")}>
              <MeyIcon name="split" size={15} />
            </button>
          </div>
        </header>

        <div className="oc-mobile-segments" role="tablist" aria-label="Session views">
          <button type="button" role="tab" aria-selected={panel === null} data-active={panel === null || undefined} onClick={() => setPanel(null)}>Session</button>
          <button type="button" role="tab" aria-selected={panel === "review"} data-active={panel === "review" || undefined} onClick={() => setPanel("review")}>Changes</button>
          <button type="button" role="tab" aria-selected={panel === "context"} data-active={panel === "context" || undefined} onClick={() => setPanel("context")}>More…</button>
        </div>

        <div className="oc-scroll" ref={scrollRef} onScroll={onScroll} style={{ position: "relative" }}>
          <Transcript messages={messages} />
          {running && (
            <div style={{ maxWidth: 720, margin: "0 auto 18px", padding: "0 24px" }}>
              <span className="oc-working"><span className="oc-working-dot" /> Working</span>
            </div>
          )}
          {!nearBottom && (
            <button
              type="button"
              onClick={() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }}
              style={{ position: "sticky", bottom: 12, marginLeft: "auto", marginRight: 16, display: "flex", background: "var(--mey-surface-muted)", color: "var(--mey-text)", border: "1px solid var(--mey-line-strong)", borderRadius: 999, padding: "6px 12px", font: "inherit", fontSize: 12.5, cursor: "pointer", float: "right" }}
            >
              Jump to latest
            </button>
          )}
        </div>

        <div style={{ flex: "none", padding: "10px 16px 14px" }}>
          <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", flexDirection: "column", gap: 10 }}>
            {error && (
              <div role="alert" style={{ border: "1px solid var(--mey-danger)", borderRadius: 10, padding: "8px 12px", fontSize: 12.5, color: "var(--mey-danger)" }}>
                {error}
              </div>
            )}
            {inbox.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {inbox.map((item) => (
                  <span key={item.id} className="oc-file-chip">
                    Queued: {(item.payload?.text ?? item.type ?? "message").slice(0, 48)}
                    <button type="button" aria-label="Remove queued message" onClick={async () => { setInbox((p) => p.filter((x) => x.id !== item.id)); if (live && !isDemoId) { try { await removeInboxItem(id, item.id); } catch { /* local only */ } } }} style={{ border: 0, background: "none", color: "inherit", cursor: "pointer", marginLeft: 4 }}>×</button>
                  </span>
                ))}
              </div>
            )}
            {forms.map((form) => {
              const questions: MeyQuestion[] = form.fields
                .filter((f) => f.type === "string" || f.type === "multiselect")
                .map((f) => ({
                  id: f.key,
                  header: form.title,
                  question: f.title ?? f.key,
                  multiple: f.type === "multiselect",
                  custom: f.custom !== false,
                  options: (f.options ?? []).map((o) => ({ label: o.label, description: o.description, value: o.value })),
                }));
              if (questions.length === 0) return null;
              return (
                <MeyQuestionCard
                  key={form.id}
                  questions={questions}
                  submitLabel="Answer"
                  onAnswer={(answers) => void answerForm(form, answers)}
                />
              );
            })}
            {permissions.map((req) => (
              <div key={req.id} style={{ border: "1px solid var(--mey-line-strong)", borderRadius: 12, background: "var(--mey-surface-muted)", padding: "12px 14px" }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{req.action}</div>
                <div className="oc-muted" style={{ fontSize: 12.5, marginTop: 3 }}>
                  {req.resources.join(", ")}
                  {req.message ? <> — {req.message}</> : null}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <MeyButton size="sm" variant="ghost" onClick={() => void decidePermission(req, "reject")}>Deny</MeyButton>
                  <MeyButton size="sm" variant="secondary" onClick={() => void decidePermission(req, "once")}>Allow once</MeyButton>
                  <MeyButton size="sm" onClick={() => void decidePermission(req, "always")}>Always allow</MeyButton>
                </div>
              </div>
            ))}
            <SessionComposer
              busy={running || sending}
              placeholder={running ? "Add follow-up, / for commands, @ for context…" : "Add follow-up, / for commands, @ for context…"}
              onSend={(text, atts) => void send(text, atts)}
              onStop={() => void stop()}
              agents={agents}
              agent={session.agent}
              showAgent={prefs.showAgent}
              onAgentChange={async (agentId) => {
                setSession((prev) => (prev ? { ...prev, agent: agentId } : prev));
                if (live && !isDemoId) { try { await setSessionAgent(id, agentId); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } }
              }}
              models={modelOptions}
              modelValue={session.model?.id}
              onModelChange={async (m) => {
                setSession((prev) => (prev ? { ...prev, model: { id: m.id, providerID: m.providerID } } : prev));
                if (live && !isDemoId) { try { await setSessionModel(id, { id: m.id, providerID: m.providerID }); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } }
              }}
              commands={commands}
              atItems={atItems}
            />
          </div>
        </div>
      </main>

      {panel && (
        <aside
          className="oc-side-panel"
          style={{ width: 420, maxWidth: "92vw", flex: "none", borderLeft: "1px solid var(--mey-line)", display: "flex", flexDirection: "column", minHeight: 0, background: "var(--mey-surface)" }}
          aria-label={panel === "context" ? "Session context" : "Review"}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderBottom: "1px solid var(--mey-line)", flex: "none" }}>
            <span className="oc-topbar__tab" data-active="true" style={{ background: "color-mix(in srgb, var(--mey-text) 10%, transparent)", color: "var(--mey-text)" }}>
              <MeyIcon name="dot" size={13} /> {panel === "context" ? "Context" : "Review"}
              <button type="button" className="oc-topbar__tab-close" aria-label="Close panel" onClick={() => setPanel(null)}>×</button>
            </span>
            <span className="oc-muted" style={{ marginLeft: "auto", fontSize: 12 }}>{diffFiles.length > 0 && panel === "review" ? `${formatNumber(diffFiles.length)} files` : ""}</span>
          </div>

          {panel === "context" ? (
            <div className="oc-scroll" style={{ padding: "16px 18px 24px" }}>
              <dl style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px 24px", margin: 0 }}>
                {[
                  ["Session", title],
                  ["Messages", formatNumber(counts.messages)],
                  ["Provider", providerName(session.model?.providerID)],
                  ["Model", models.find((m) => m.id === session.model?.id)?.name ?? session.model?.id ?? "—"],
                  ["Context Limit", formatNumber(limitTokens)],
                  ["Total Tokens", formatNumber(usedTokens)],
                  ["Usage", `${limitTokens > 0 ? Math.round((usedTokens / limitTokens) * 100) : 0}%`],
                  ["Input Tokens", formatNumber(usage?.cache?.last?.input ?? session.tokens?.input ?? 0)],
                  ["Output Tokens", formatNumber(usage?.window?.lastOutput ?? session.tokens?.output ?? 0)],
                  ["Reasoning Tokens", formatNumber(usage?.window?.lastReasoning ?? session.tokens?.reasoning ?? 0)],
                  ["Cache Tokens (read/write)", `${formatNumber(usage?.cache?.last?.cacheRead ?? session.tokens?.cache.read ?? 0)} / ${formatNumber(usage?.cache?.last?.cacheWrite ?? session.tokens?.cache.write ?? 0)}`],
                  ["User Messages", formatNumber(counts.user)],
                  ["Assistant Messages", formatNumber(counts.assistant)],
                  ["Session Created", fmtDate(session.time.created)],
                  ["Last Activity", fmtDate(session.time.updated)],
                  ["Cost", `$${(session.cost ?? 0).toFixed(4)}`],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="oc-muted" style={{ fontSize: 12, marginBottom: 3 }}>{k}</dt>
                    <dd style={{ margin: 0, fontSize: 13, fontWeight: 600, overflowWrap: "anywhere" }}>{v}</dd>
                  </div>
                ))}
              </dl>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "26px 0 10px" }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>Raw messages</span>
                <button type="button" onClick={() => void doExport()} style={{ background: "none", border: 0, color: "var(--mey-text-muted)", font: "inherit", fontSize: 12.5, cursor: "pointer" }}>
                  ↓ Export session
                </button>
              </div>
              <div style={{ border: "1px solid var(--mey-line)", borderRadius: 10, overflow: "hidden" }}>
                {[...messages].reverse().map((m) => (
                  <details key={m.id} style={{ borderBottom: "1px solid var(--mey-line)" }}>
                    <summary style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 12px", cursor: "pointer", fontFamily: "var(--mey-font-mono, ui-monospace, monospace)", fontSize: 11.5 }}>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.type} <span className="oc-muted">• {m.id}</span></span>
                      <span className="oc-muted" style={{ flex: "none" }}>{fmtDate(m.time.created)}</span>
                    </summary>
                    <pre style={{ margin: 0, padding: "8px 12px", fontSize: 11, overflowX: "auto", background: "var(--mey-surface-muted)" }}>{JSON.stringify(m, null, 2).slice(0, 4000)}</pre>
                  </details>
                ))}
                {messages.length === 0 && <p className="oc-muted" style={{ padding: 12, fontSize: 12.5 }}>No messages loaded.</p>}
              </div>
              <p className="oc-muted" style={{ fontSize: 11.5, marginTop: 10 }}>
                Context used {formatCompactCount(usedTokens)} of {formatCompactCount(limitTokens)} tokens.
              </p>
            </div>
          ) : (
            <div className="oc-scroll" style={{ padding: "14px 16px 24px" }}>
              {diffFiles.length === 0 ? (
                <p className="oc-muted" style={{ fontSize: 13 }}>No changes recorded for this session yet.</p>
              ) : (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 2, marginBottom: 14 }}>
                    {diffFiles.map((d) => {
                      const c = diffCounts(d.patch);
                      return (
                        <button
                          key={d.file}
                          type="button"
                          className="oc-session-row"
                          style={reviewFile === d.file ? { background: "color-mix(in srgb, var(--mey-text) 8%, transparent)" } : undefined}
                          onClick={() => setReviewFile(d.file)}
                        >
                          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "var(--mey-font-mono, ui-monospace, monospace)", fontSize: 12.5 }}>{d.file}</span>
                          <span style={{ color: "var(--mey-success)", fontSize: 12 }}>+{c.add}</span>
                          <span style={{ color: "var(--mey-danger)", fontSize: 12 }}>−{c.del}</span>
                        </button>
                      );
                    })}
                  </div>
                  {reviewFile && (
                    <MeyDiffView title={reviewFile} diff={diffFiles.find((d) => d.file === reviewFile)?.patch ?? ""} />
                  )}
                  {!reviewFile && diffFiles[0] && (
                    <MeyDiffView title={diffFiles[0].file} diff={diffFiles[0].patch ?? ""} />
                  )}
                </>
              )}
            </div>
          )}
        </aside>
      )}
      <style>{`@media (max-width: 760px) { .oc-side-panel { position: fixed; inset: 0; z-index: 60; width: 100% !important; } }`}</style>
    </div>
  );
}
