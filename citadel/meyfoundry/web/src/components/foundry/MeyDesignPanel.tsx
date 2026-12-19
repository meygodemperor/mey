"use client";

import {
  MeyAgentPicker,
  MeyButton,
  MeyChatComposer,
  MeyIcon,
  MeyInput,
  MeyModelPicker,
  MeyQuestionCard,
  MeyReviewPanel,
  MeyUsageMeter,
  formatNumber,
  type MeyChatComposerAttachment,
  type MeyModelOption,
  type MeyQuestion,
} from "@meymatrix/ui";
import {
  getSessionUsage,
  interruptSession,
  listActiveSessions,
  listForms,
  listInbox,
  listMessages,
  listPermissions,
  listSessionDiff,
  loadPrefs,
  promptSession,
  removeInboxItem,
  replyForm,
  replyPermission,
  runSessionCommand,
  setSessionAgent,
  setSessionModel,
  subscribeEvents,
  type AgentInfo,
  type CommandInfo,
  type DiffFile,
  type FormInfo,
  type PermissionRequest,
  type SessionMessage,
  type UsageInfo,
} from "@meymatrix/opencode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCharacterStore } from "@/lib/character-store";
import type { CharacterState } from "@/lib/character-types";
import {
  COSTUMER_AGENT,
  bootAgent,
  modelHasImageInput,
  pickDefaultModel,
  rememberModel,
  slugifyName,
  startDesignSession,
  type AgentBoot,
  type ModelOption,
} from "@/lib/foundry-agent";
import { FoundryTranscript } from "./FoundryTranscript";

interface ComposerAttachment extends MeyChatComposerAttachment {
  dataUrl?: string;
  mime?: string;
}

interface ShotsInfo {
  iter: string;
  angles: string[];
}

interface InboxItem {
  id: string;
  type?: string;
  payload?: { text?: string };
}

const MAX_ATTACH_BYTES = 4_000_000;

export default function MeyDesignPanel() {
  const loadCharacter = useCharacterStore((s) => s.load);
  const storeName = useCharacterStore((s) => s.character.name);

  const [boot, setBoot] = useState<AgentBoot | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [model, setModel] = useState<ModelOption | undefined>(undefined);
  const [agentId, setAgentId] = useState<string>(COSTUMER_AGENT);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [running, setRunning] = useState(false);
  const [sending, setSending] = useState(false);
  const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
  const [forms, setForms] = useState<FormInfo[]>([]);
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [diffFiles, setDiffFiles] = useState<DiffFile[]>([]);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  const [heroName, setHeroName] = useState(storeName);
  const [shots, setShots] = useState<ShotsInfo | null>(null);
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const wasRunning = useRef(false);
  const slug = slugifyName(heroName);

  /* ---- boot: models / agents / commands ---- */
  useEffect(() => {
    let alive = true;
    bootAgent()
      .then((b) => {
        if (!alive) return;
        setBoot(b);
        const def = pickDefaultModel(b);
        if (def) setModel(def);
        if (!b.live) {
          setBootError(
            "OpenCode server unreachable via /api/oc — is the shared service running with OPENCODE_UPSTREAM/PASSWORD set?",
          );
        }
      })
      .catch((e) => {
        if (alive) setBootError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      alive = false;
    };
  }, []);

  const selectedModelInfo = useMemo(
    () =>
      boot?.models.find(
        (m) =>
          (m.modelID ?? m.id) === model?.id &&
          m.providerID === model?.providerID,
      ),
    [boot, model],
  );
  const visionOk = selectedModelInfo
    ? modelHasImageInput(selectedModelInfo)
    : true;

  /* ---- pull the agent's latest state.json + renders into the viewport ---- */
  const pullCharacter = useCallback(async () => {
    try {
      const res = await fetch(`/api/character/${encodeURIComponent(slug)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        character: CharacterState;
        shots: ShotsInfo | null;
      };
      loadCharacter(data.character);
      setShots(data.shots);
    } catch {
      /* character file may not exist yet */
    }
  }, [slug, loadCharacter]);

  /* ---- session refresh (poll + SSE, meyprompt pattern) ---- */
  const refresh = useCallback(async () => {
    if (!sessionId) return;
    const [msgs, active, perms, frms, ib, diff, usg] =
      await Promise.allSettled([
        listMessages(sessionId, { limit: 300 }),
        listActiveSessions(),
        listPermissions(sessionId),
        listForms(sessionId),
        listInbox(sessionId),
        listSessionDiff(sessionId),
        getSessionUsage(sessionId),
      ]);
    if (msgs.status === "fulfilled") setMessages(msgs.value);
    let nowRunning = running;
    if (active.status === "fulfilled") {
      nowRunning = Boolean(active.value[sessionId]);
      setRunning(nowRunning);
    }
    if (perms.status === "fulfilled") setPermissions(perms.value);
    if (frms.status === "fulfilled") {
      setForms(
        frms.value.filter(
          (f) => f.state?.status !== "answered" && f.state?.status !== "cancelled",
        ),
      );
    }
    if (ib.status === "fulfilled") setInbox(ib.value);
    if (diff.status === "fulfilled") setDiffFiles(diff.value);
    if (usg.status === "fulfilled") setUsage(usg.value);
    // Turn just finished: reload viewport + latest render.
    if (wasRunning.current && !nowRunning) {
      void pullCharacter();
    }
    wasRunning.current = nowRunning;
  }, [sessionId, running, pullCharacter]);

  useEffect(() => {
    if (!sessionId) return;
    void refresh();
    const unsub = subscribeEvents(() => void refresh());
    const timer = setInterval(() => void refresh(), 4000);
    return () => {
      unsub();
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  /* ---- attachments (reference photo, ≤4MB data-URLs) ---- */
  const pickFiles = (files: FileList | null) => {
    if (!files) return;
    const rejected: string[] = [];
    Array.from(files).forEach((file) => {
      if (file.size > MAX_ATTACH_BYTES) {
        rejected.push(file.name);
        return;
      }
      const entry: ComposerAttachment = {
        id: `${Date.now()}-${file.name}`,
        label: file.name,
        mime: file.type || undefined,
      };
      const reader = new FileReader();
      reader.onload = () => {
        entry.dataUrl = String(reader.result);
        setAttachments((prev) => [...prev, entry]);
      };
      reader.readAsDataURL(file);
    });
    if (rejected.length) {
      setError(`${rejected.join(", ")} too large to attach (4 MB cap).`);
    }
  };

  /* ---- send ---- */
  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;
    setError(null);
    setSending(true);
    try {
      const files = attachments
        .filter((a) => a.dataUrl)
        .map((a) => ({ uri: a.dataUrl as string, name: a.label }));
      if (!sessionId) {
        if (files.length === 0) {
          setError(
            "Attach a reference photo first — the designer works from an image.",
          );
          return;
        }
        if (!model) {
          setError("Pick a model first (OpenCode server unreachable?).");
          return;
        }
        const brief = [
          `You are designing a MeyFoundry superhero character named "${heroName.trim() || "Hero"}" (slug: ${slug}) from the attached reference image.`,
          "",
          `Work ONLY in characters/${slug}/state.json (the CharacterState format — read src/lib/character-types.ts and src/lib/pieces.ts first).`,
          `After every edit run exactly: npm run foundry:render -- --character ${slug}`,
          `Then read the PNGs it writes under shots/${slug}/<iter>/ and compare them against the reference in one look: enumerate up to 5 diffs (REGION | REFERENCE shows X | RENDER shows Y | evidence), ordered silhouette > placement > colour > detail. Make ONE scoped fix per turn. Never touch tooling/, src/, or anything outside characters/${slug}/.`,
          "End EVERY turn with exactly:",
          "MATCH_SCORE: 0-5 | CHANGED: [...] | REGRESSION_RISK: [...] | VERDICT: iterate | accept | restart-from-best",
          "",
          `Brief: ${trimmed || "Match the reference as closely as you can."}`,
        ].join("\n");
        const session = await startDesignSession({
          characterName: slug,
          agent: agentId || COSTUMER_AGENT,
          model,
        });
        setSessionId(session.id);
        await promptSession(session.id, {
          text: brief,
          files,
          delivery: loadPrefs().followUpBehavior,
        });
      } else {
        const slash = trimmed.match(/^\/([a-z][\w-]*)\s*(.*)$/s);
        const command = slash
          ? boot?.commands.find((c) => c.name === slash[1])
          : undefined;
        if (command && slash) {
          await runSessionCommand(sessionId, command.name, slash[2] ?? "");
        } else {
          await promptSession(sessionId, {
            text: trimmed,
            files: files.length ? files : undefined,
            delivery: loadPrefs().followUpBehavior,
          });
        }
      }
      setAttachments([]);
      window.setTimeout(() => void refresh(), 600);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSending(false);
    }
  };

  const stop = async () => {
    if (!sessionId) return;
    try {
      await interruptSession(sessionId);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    window.setTimeout(() => void refresh(), 400);
  };

  const decidePermission = async (
    req: PermissionRequest,
    decision: "once" | "always" | "reject",
  ) => {
    if (!sessionId) return;
    setPermissions((prev) => prev.filter((p) => p.id !== req.id));
    try {
      await replyPermission(sessionId, req.id, decision);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const answerForm = async (
    form: FormInfo,
    answers: Record<string, string | string[]>,
  ) => {
    if (!sessionId) return;
    const answer: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(answers)) answer[k] = v;
    setForms((prev) => prev.filter((f) => f.id !== form.id));
    try {
      await replyForm(sessionId, form.id, answer);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const newDesign = () => {
    setSessionId(null);
    setMessages([]);
    setPermissions([]);
    setForms([]);
    setInbox([]);
    setDiffFiles([]);
    setUsage(null);
    setError(null);
    wasRunning.current = false;
  };

  const usedTokens =
    usage?.window?.measured ?? usage?.estimatedTotal ?? 0;
  const limitTokens =
    usage?.window?.limit ??
    selectedModelInfo?.limit?.context ??
    1_048_576;

  const atItems = useMemo(
    () => [
      ...(boot?.agents.filter((a) => a.mode === "subagent") ?? []).map(
        (a) => ({ id: a.id, label: a.id, description: a.description }),
      ),
      ...diffFiles.slice(0, 12).map((d) => ({ id: d.file, label: d.file })),
    ],
    [boot, diffFiles],
  );

  const latestImg = shots
    ? `/api/character/${encodeURIComponent(slug)}/shots/${encodeURIComponent(shots.iter)}/${encodeURIComponent(shots.angles.includes("front") ? "front" : (shots.angles[0] ?? "front"))}.png`
    : null;

  return (
    <div className="flex min-h-0 flex-col gap-3 rounded-2xl border border-white/10 bg-[var(--mey-surface)] p-4 lg:max-h-[640px]">
      <div className="flex items-center gap-2">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
          Agentic designer
        </h3>
        <span className="ml-auto flex items-center gap-2">
          {sessionId ? <MeyUsageMeter used={usedTokens} limit={limitTokens} /> : null}
          {boot && !boot.live ? (
            <span className="font-mono text-[10px] uppercase opacity-60">offline</span>
          ) : null}
          <MeyButton size="sm" variant="ghost" onClick={() => setShowDiff((v) => !v)}>
            Changes
          </MeyButton>
          {sessionId ? (
            <MeyButton size="sm" variant="ghost" onClick={newDesign}>
              New design
            </MeyButton>
          ) : null}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <MeyInput
          aria-label="Character name"
          value={heroName}
          onChange={(e) => setHeroName(e.target.value)}
          placeholder="Character name (e.g. Sentinel)"
        />
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] opacity-55">
          saves to characters/{slug}/state.json · {usedTokens ? `${formatNumber(usedTokens)} tokens` : "attach a reference photo to begin"}
        </p>
      </div>

      {!visionOk ? (
        <p role="alert" className="text-xs" style={{ color: "var(--mey-warning)" }}>
          Heads up: the selected model may not accept images — pick a
          vision-capable model (the picker flags image support on hover via
          capabilities) or the reference photo won&apos;t reach it.
        </p>
      ) : null}
      {bootError ? (
        <p role="alert" className="text-xs" style={{ color: "var(--mey-danger)" }}>
          {bootError}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      ) : null}

      {latestImg ? (
        <figure className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={latestImg}
            alt={`Latest render of ${slug}, iteration ${shots?.iter}`}
            className="w-full rounded-xl border border-white/10"
          />
          <figcaption className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] opacity-55">
            latest render · iter {shots?.iter}
          </figcaption>
        </figure>
      ) : null}

      {showDiff ? (
        <div className="max-h-64 shrink-0 overflow-auto">
          <MeyReviewPanel
            files={diffFiles}
            onClose={() => setShowDiff(false)}
            emptyText="No changes recorded for this session yet."
          />
        </div>
      ) : null}

      <div className="min-h-[160px] flex-1 overflow-y-auto">
        {messages.length ? (
          <FoundryTranscript messages={messages} working={running} />
        ) : (
          <p className="text-sm leading-relaxed opacity-65">
            Brief the designer: attach a reference photo (a hero you want to
            match) and say the word. It edits{" "}
            <code>characters/{slug}/state.json</code>, renders deterministically,
            compares its own screenshots to your photo, and iterates — one
            scoped fix per turn.
          </p>
        )}
      </div>

      {inbox.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {inbox.map((item) => (
            <span key={item.id} className="mey-tag--secondary inline-flex items-center gap-1 rounded-full border border-white/15 px-2 py-0.5 text-[11px]">
              Queued: {(item.payload?.text ?? item.type ?? "message").slice(0, 48)}
              <button
                type="button"
                aria-label="Remove queued message"
                onClick={async () => {
                  setInbox((p) => p.filter((x) => x.id !== item.id));
                  if (sessionId) {
                    try {
                      await removeInboxItem(sessionId, item.id);
                    } catch {
                      /* local only */
                    }
                  }
                }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {forms.map((form) => {
        const questions: MeyQuestion[] = form.fields
          .filter((f) => f.type === "string" || f.type === "multiselect")
          .map((f) => ({
            id: f.key,
            header: form.title,
            question: f.title ?? f.key,
            multiple: f.type === "multiselect",
            custom: f.custom !== false,
            options: (f.options ?? []).map((o) => ({
              label: o.label,
              description: o.description,
              value: o.value,
            })),
          }));
        if (!questions.length) return null;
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
        <div
          key={req.id}
          className="shrink-0 rounded-xl border border-[var(--mey-line-strong)] bg-[var(--mey-surface-muted)] p-3"
        >
          <div className="text-sm font-bold">{req.action}</div>
          <div className="mt-0.5 text-xs opacity-75">
            {req.resources.join(", ")}
            {req.message ? <> — {req.message}</> : null}
          </div>
          <div className="mt-2 flex gap-2">
            <MeyButton size="sm" variant="ghost" onClick={() => void decidePermission(req, "reject")}>
              Deny
            </MeyButton>
            <MeyButton size="sm" variant="secondary" onClick={() => void decidePermission(req, "once")}>
              Allow once
            </MeyButton>
            <MeyButton size="sm" onClick={() => void decidePermission(req, "always")}>
              Always allow
            </MeyButton>
          </div>
        </div>
      ))}

      {/* Pickers sit ABOVE the composer: inside its leading slot they
          overflow this narrow panel (seen in the first studio capture). */}
      {boot && (boot.agents.length > 0 || boot.modelOptions.length > 0) ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {boot.agents.length > 0 ? (
            <MeyAgentPicker
              agents={
                boot.agents.some((a) => a.id === COSTUMER_AGENT)
                  ? boot.agents
                  : [
                      {
                        id: COSTUMER_AGENT,
                        name: "Foundry Costumer",
                        mode: "primary",
                        description:
                          "MeyFoundry costume designer (project agent)",
                      },
                      ...boot.agents,
                    ]
              }
              value={agentId}
              onChange={async (id: string) => {
                setAgentId(id);
                if (sessionId) {
                  try {
                    await setSessionAgent(sessionId, id);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : String(e));
                  }
                }
              }}
            />
          ) : null}
          {boot.modelOptions.length > 0 ? (
            <MeyModelPicker
              models={boot.modelOptions}
              value={model?.id}
              placeholder="Select model"
              onChange={async (opt: MeyModelOption) => {
                const found = boot.modelOptions.find(
                  (o) => o.id === opt.id && o.providerID === opt.providerID,
                );
                if (found) {
                  setModel(found);
                  rememberModel(found.id);
                }
                if (sessionId) {
                  try {
                    await setSessionModel(sessionId, {
                      id: opt.id,
                      providerID: opt.providerID,
                    });
                  } catch (e) {
                    setError(e instanceof Error ? e.message : String(e));
                  }
                }
              }}
            />
          ) : null}
        </div>
      ) : null}

      <div className="shrink-0">
        <MeyChatComposer
          busy={running || sending}
          placeholder={
            sessionId
              ? "Steer the design… (/ commands, @ context)"
              : "Describe the hero — attach a reference photo first…"
          }
          onStop={() => void stop()}
          onSend={(text) => void send(text)}
          attachments={attachments}
          onRemoveAttachment={(id) =>
            setAttachments((prev) => prev.filter((a) => a.id !== id))
          }
          slashItems={(boot?.commands ?? []).map((c: CommandInfo) => ({
            id: c.name,
            label: c.name,
            description: c.description,
          }))}
          atItems={atItems}
          leading={
            <>
              <button
                type="button"
                aria-label="Attach reference photo"
                title="Attach reference photo"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center justify-center rounded-full border border-white/15 p-1.5"
              >
                <MeyIcon name="plus" size={16} />
              </button>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="image/*"
                hidden
                aria-label="Attach reference photo"
                onChange={(e) => {
                  pickFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </>
          }
        />
      </div>
    </div>
  );
}
