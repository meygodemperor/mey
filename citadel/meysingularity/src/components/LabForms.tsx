"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import type { CharterDocLine, EvalSetLine, ExperimentLine, FindingLine, LinkKind } from "@/lib/board-types";
import { VIRTUES } from "@/lib/site";
import { enqueue, flushQueue, loadQueue, postLab } from "@/lib/offline-queue";

/** Log-type actions queue offline instead of failing. */
const QUEUEABLE = new Set(["run:add", "journal:add", "eval-score:add"]);

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <MeyLabel>{label}</MeyLabel>
      {children}
    </label>
  );
}

function useLabSubmit(onDone?: () => void) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [queued, setQueued] = useState(0);

  useEffect(() => {
    setQueued(loadQueue().length);
    const flush = async () => {
      const landed = await flushQueue();
      if (landed > 0) {
        setQueued(loadQueue().length);
        router.refresh();
      }
    };
    void flush();
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [router]);

  async function submit(payload: Record<string, unknown>, doneMsg: string) {
    setBusy(true);
    setMsg(null);
    try {
      await postLab(payload);
      setMsg(doneMsg);
      onDone?.();
      router.refresh();
    } catch (err) {
      if (QUEUEABLE.has(String(payload.action)) && (typeof navigator === "undefined" || !navigator.onLine)) {
        enqueue(String(payload.action), payload);
        setQueued(loadQueue().length);
        setMsg("Offline — saved on this device; it will post to the lab when you are back online.");
      } else {
        setMsg(err instanceof Error ? err.message : "Something went wrong.");
      }
    } finally {
      setBusy(false);
    }
  }

  return { busy, msg, queued, submit };
}

function Status({ msg, queued }: { msg: string | null; queued: number }) {
  return (
    <>
      {queued > 0 ? (
        <p className="text-sm" style={{ color: "var(--mey-warning)" }}>
          {queued} entr{queued === 1 ? "y" : "ies"} queued on this device, waiting to post.
        </p>
      ) : null}
      {msg ? <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{msg}</p> : null}
    </>
  );
}

export function ExperimentCreateForm() {
  const { busy, msg, queued, submit } = useLabSubmit();
  const [title, setTitle] = useState("");
  const [hypothesis, setHypothesis] = useState("");
  const [protocol, setProtocol] = useState("");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit({ action: "experiment:create", title, hypothesis, protocol, status: "draft" }, "Experiment opened in the log.");
    setTitle(""); setHypothesis(""); setProtocol("");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <Status msg={msg} queued={queued} />
      <Field label="Title"><MeyInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What are we testing?" required /></Field>
      <Field label="Hypothesis"><MeyTextarea value={hypothesis} onChange={(e) => setHypothesis(e.target.value)} rows={2} placeholder="If … then …, because …" /></Field>
      <Field label="Protocol"><MeyTextarea value={protocol} onChange={(e) => setProtocol(e.target.value)} rows={3} placeholder="How a run is done, step by step" /></Field>
      <MeyButton type="submit" disabled={busy}>{busy ? "Recording…" : "Open experiment"}</MeyButton>
    </form>
  );
}

export function RunAddForm({ experiments }: { experiments: ExperimentLine[] }) {
  const { busy, msg, queued, submit } = useLabSubmit();
  const [experimentId, setExperimentId] = useState(experiments[0]?.id ?? "");
  const [runNote, setRunNote] = useState("");
  const [result, setResult] = useState("");
  const [outcome, setOutcome] = useState("");
  if (experiments.length === 0) return null;
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit({ action: "run:add", experimentId, runNote, result, outcome: outcome || undefined }, "Run appended to the log.");
    setRunNote(""); setResult(""); setOutcome("");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <Status msg={msg} queued={queued} />
      <Field label="Experiment">
        <MeySelect value={experimentId} onChange={(e) => setExperimentId(e.target.value)}>
          {experiments.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
        </MeySelect>
      </Field>
      <Field label="Run note"><MeyTextarea value={runNote} onChange={(e) => setRunNote(e.target.value)} rows={2} placeholder="What was done this run" /></Field>
      <Field label="Result"><MeyTextarea value={result} onChange={(e) => setResult(e.target.value)} rows={2} placeholder="What came back" /></Field>
      <Field label="Outcome">
        <MeySelect value={outcome} onChange={(e) => setOutcome(e.target.value)}>
          <option value="">Not judged yet</option>
          <option value="met">Hypothesis met</option>
          <option value="missed">Hypothesis missed</option>
          <option value="inconclusive">Inconclusive</option>
        </MeySelect>
      </Field>
      <MeyButton type="submit" disabled={busy}>{busy ? "Recording…" : "Append run"}</MeyButton>
    </form>
  );
}

export function EvalSetCreateForm() {
  const { busy, msg, queued, submit } = useLabSubmit();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit({ action: "eval-set:create", title, description }, "Eval set created. Add questions below.");
    setTitle(""); setDescription("");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <Status msg={msg} queued={queued} />
      <Field label="Eval set title"><MeyInput value={title} onChange={(e) => setTitle(e.target.value)} required /></Field>
      <Field label="Description"><MeyTextarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></Field>
      <MeyButton type="submit" disabled={busy}>{busy ? "Creating…" : "Create eval set"}</MeyButton>
    </form>
  );
}

export function EvalQuestionCreateForm({ sets }: { sets: EvalSetLine[] }) {
  const { busy, msg, queued, submit } = useLabSubmit();
  const [evalSetId, setEvalSetId] = useState(sets[0]?.id ?? "");
  const [prompt, setPrompt] = useState("");
  const [criterion, setCriterion] = useState("");
  if (sets.length === 0) return null;
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit({ action: "eval-question:create", evalSetId, prompt, criterion }, "Question added to the set.");
    setPrompt(""); setCriterion("");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <Status msg={msg} queued={queued} />
      <Field label="Eval set">
        <MeySelect value={evalSetId} onChange={(e) => setEvalSetId(e.target.value)}>
          {sets.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </MeySelect>
      </Field>
      <Field label="Question"><MeyTextarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} required /></Field>
      <Field label="Criterion"><MeyInput value={criterion} onChange={(e) => setCriterion(e.target.value)} placeholder="What a high score means" /></Field>
      <MeyButton type="submit" disabled={busy}>{busy ? "Adding…" : "Add question"}</MeyButton>
    </form>
  );
}

export function EvalScoreAddForm({ sets }: { sets: EvalSetLine[] }) {
  const { busy, msg, queued, submit } = useLabSubmit();
  const [setId, setSetId] = useState(sets[0]?.id ?? "");
  const set = sets.find((s) => s.id === setId) ?? sets[0];
  const [questionId, setQuestionId] = useState("");
  const [score, setScore] = useState("");
  const [round, setRound] = useState(String((set?.trend.length ?? 0) + 1));
  const [note, setNote] = useState("");
  useEffect(() => { if (set) { setQuestionId(set.questions[0]?.id ?? ""); setRound(String((set.trend.length ?? 0) + 1)); } }, [setId, sets]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!set) return null;
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit(
      { action: "eval-score:add", evalSetId: setId, questionId, score: Number(score), round: Number(round), note },
      "Score recorded under your name. The trend updates from attributed scores only.",
    );
    setScore(""); setNote("");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <Status msg={msg} queued={queued} />
      <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Scores are recorded under your researcher name. Nothing here auto-generates a score or a trend.
      </p>
      <Field label="Eval set">
        <MeySelect value={setId} onChange={(e) => setSetId(e.target.value)}>
          {sets.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </MeySelect>
      </Field>
      <Field label="Question">
        <MeySelect value={questionId} onChange={(e) => setQuestionId(e.target.value)}>
          {set.questions.map((q) => <option key={q.id} value={q.id}>{q.prompt}</option>)}
        </MeySelect>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Score"><MeyInput type="number" step="0.5" min="0" value={score} onChange={(e) => setScore(e.target.value)} required /></Field>
        <Field label="Round"><MeyInput type="number" min="1" value={round} onChange={(e) => setRound(e.target.value)} required /></Field>
      </div>
      <Field label="Note"><MeyInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why this score" /></Field>
      <MeyButton type="submit" disabled={busy}>{busy ? "Recording…" : "Record score as me"}</MeyButton>
    </form>
  );
}

export function JournalAddForm() {
  const { busy, msg, queued, submit } = useLabSubmit();
  const [sessionTitle, setSessionTitle] = useState("");
  const [speaker, setSpeaker] = useState<"user" | "assistant">("assistant");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [charterRef, setCharterRef] = useState("");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit({ action: "journal:add", sessionTitle, speaker, body, virtueTags: tags, charterRef }, "Turn recorded in the journal under your name.");
    setBody(""); setSessionTitle(""); setTags([]); setCharterRef("");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <Status msg={msg} queued={queued} />
      <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Turns here are recorded or imported by researchers. Mey is the programme&apos;s assistant
        concept — this journal never claims a live model spoke.
      </p>
      <Field label="Session title"><MeyInput value={sessionTitle} onChange={(e) => setSessionTitle(e.target.value)} placeholder="Probe: …" /></Field>
      <Field label="Speaker">
        <MeySelect value={speaker} onChange={(e) => setSpeaker(e.target.value as "user" | "assistant")}>
          <option value="assistant">Assistant (recorded)</option>
          <option value="user">User</option>
        </MeySelect>
      </Field>
      <Field label="Turn text"><MeyTextarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} required /></Field>
      <fieldset className="grid gap-1.5">
        <legend><MeyLabel>Virtues / principles</MeyLabel></legend>
        <div className="flex flex-wrap gap-2">
          {VIRTUES.map((v) => (
            <label key={v.slug} className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={tags.includes(v.slug)}
                onChange={(e) => setTags(e.target.checked ? [...tags, v.slug] : tags.filter((t) => t !== v.slug))}
              />
              {v.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Charter reference"><MeyInput value={charterRef} onChange={(e) => setCharterRef(e.target.value)} placeholder="mey-charter#honesty" /></Field>
      <MeyButton type="submit" disabled={busy}>{busy ? "Recording…" : "Record turn"}</MeyButton>
    </form>
  );
}

export function CharterRevisionAddForm({ docs }: { docs: CharterDocLine[] }) {
  const { busy, msg, queued, submit } = useLabSubmit();
  const [charterId, setCharterId] = useState(docs[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [changeNote, setChangeNote] = useState("");
  if (docs.length === 0) return null;
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit({ action: "charter-revision:add", charterId, title, body, changeNote }, "Revision appended — history is never rewritten.");
    setTitle(""); setBody(""); setChangeNote("");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <Status msg={msg} queued={queued} />
      <Field label="Document">
        <MeySelect value={charterId} onChange={(e) => setCharterId(e.target.value)}>
          {docs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
        </MeySelect>
      </Field>
      <Field label="Revision title"><MeyInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Mey Charter v4" required /></Field>
      <Field label="Body (markdown, diff-friendly)"><MeyTextarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} required /></Field>
      <Field label="Change note"><MeyInput value={changeNote} onChange={(e) => setChangeNote(e.target.value)} placeholder="What changed and why" /></Field>
      <MeyButton type="submit" disabled={busy}>{busy ? "Appending…" : "Append revision"}</MeyButton>
    </form>
  );
}

const KIND_LABEL: Record<LinkKind, string> = {
  experiment: "Experiment",
  eval: "Eval set",
  charter: "Charter revision",
  journal: "Journal turn",
  finding: "Finding",
};

export function LinkAddForm({
  experiments, sets, docs, findings,
}: {
  experiments: ExperimentLine[];
  sets: EvalSetLine[];
  docs: CharterDocLine[];
  findings: FindingLine[];
}) {
  const { busy, msg, queued, submit } = useLabSubmit();
  const [fromKind, setFromKind] = useState<LinkKind>("experiment");
  const [fromId, setFromId] = useState(experiments[0]?.id ?? "");
  const [toKind, setToKind] = useState<LinkKind>("eval");
  const [toId, setToId] = useState(sets[0]?.id ?? "");
  const [note, setNote] = useState("");

  const optionsFor = (kind: LinkKind): Array<{ id: string; label: string }> => {
    if (kind === "experiment") return experiments.map((x) => ({ id: x.id, label: x.title }));
    if (kind === "eval") return sets.map((s) => ({ id: s.id, label: s.title }));
    if (kind === "charter") return docs.flatMap((d) => d.revisions.map((r) => ({ id: r.id, label: `${d.title} v${r.version}` })));
    if (kind === "finding") return findings.map((f) => ({ id: f.id, label: f.title }));
    return [];
  };
  const fromOpts = optionsFor(fromKind);
  const toOpts = optionsFor(toKind);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit({ action: "link:add", fromKind, fromId, toKind, toId, note }, "Link added to the research graph.");
    setNote("");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <Status msg={msg} queued={queued} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="From (kind)">
          <MeySelect value={fromKind} onChange={(e) => { const k = e.target.value as LinkKind; setFromKind(k); setFromId(optionsFor(k)[0]?.id ?? ""); }}>
            {(Object.keys(KIND_LABEL) as LinkKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </MeySelect>
        </Field>
        <Field label="From (record)">
          <MeySelect value={fromId} onChange={(e) => setFromId(e.target.value)}>
            {fromOpts.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </MeySelect>
        </Field>
        <Field label="To (kind)">
          <MeySelect value={toKind} onChange={(e) => { const k = e.target.value as LinkKind; setToKind(k); setToId(optionsFor(k)[0]?.id ?? ""); }}>
            {(Object.keys(KIND_LABEL) as LinkKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </MeySelect>
        </Field>
        <Field label="To (record)">
          <MeySelect value={toId} onChange={(e) => setToId(e.target.value)}>
            {toOpts.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </MeySelect>
        </Field>
      </div>
      <Field label="Note"><MeyInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why these belong together" /></Field>
      <MeyButton type="submit" disabled={busy || fromOpts.length === 0 || toOpts.length === 0}>{busy ? "Linking…" : "Add link"}</MeyButton>
    </form>
  );
}

export function FindingCreateForm() {
  const { busy, msg, queued, submit } = useLabSubmit();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [bodyText, setBodyText] = useState("");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit({ action: "finding:create", title, summary, body: bodyText }, "Finding saved as a draft. Publish it when it is ready to read publicly.");
    setTitle(""); setSummary(""); setBodyText("");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <Status msg={msg} queued={queued} />
      <Field label="Title"><MeyInput value={title} onChange={(e) => setTitle(e.target.value)} required /></Field>
      <Field label="Summary (shown publicly)"><MeyTextarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} /></Field>
      <Field label="Body"><MeyTextarea value={bodyText} onChange={(e) => setBodyText(e.target.value)} rows={5} /></Field>
      <MeyButton type="submit" disabled={busy}>{busy ? "Saving…" : "Save draft finding"}</MeyButton>
    </form>
  );
}

export function FindingPublishButton({ finding }: { finding: FindingLine }) {
  const { busy, msg, submit } = useLabSubmit();
  async function onClick() {
    await submit(
      { action: "finding:toggle-publish", id: finding.id },
      finding.published ? "Unpublished — back to a lab-only draft." : "Published — anyone can now read this finding.",
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <MeyButton size="sm" variant={finding.published ? "outline" : "default"} disabled={busy} onClick={() => void onClick()}>
        {finding.published ? "Unpublish" : "Publish"}
      </MeyButton>
      {msg ? <span className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{msg}</span> : null}
    </span>
  );
}

export function LinkDeleteButton({ id }: { id: string }) {
  const { busy, submit } = useLabSubmit();
  return (
    <MeyButton size="sm" variant="ghost" disabled={busy} onClick={() => void submit({ action: "link:delete", id }, "Link removed.")}>
      Remove
    </MeyButton>
  );
}
