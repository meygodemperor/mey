"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyCard, MeySelect } from "@meymatrix/ui";
import { COUNCIL_MODES } from "@/lib/landing";
import { AI_PROXIES, type CouncilData } from "@/lib/board-types";

type ModeId = (typeof COUNCIL_MODES)[number]["id"];

/**
 * CouncilDemo — "your voice, your recall", now real: the pills persist
 * a per-topic delegation (self / follow a hero / AI proxy), votes on
 * the selected issue persist with derived tallies, and revoking is
 * one tap. Signed-out browsing keeps the original demo behaviour
 * (messages move, nothing writes) with a sign-in path to make it stick.
 */
export default function CouncilDemo({ data }: { data: CouncilData }) {
  const router = useRouter();
  const [issueSlug, setIssueSlug] = useState(data.issues[0]?.slug ?? "");
  const [localMode, setLocalMode] = useState<ModeId>("vote");
  const [delegateHeroId, setDelegateHeroId] = useState<string>("");
  const [aiProxy, setAiProxy] = useState<string>("steward");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const issue = data.issues.find((i) => i.slug === issueSlug) ?? data.issues[0];
  const persistedMode: ModeId = data.myDelegation?.mode === "hero" ? "hero" : data.myDelegation?.mode === "ai" ? "ai" : "vote";
  const activeMode: ModeId = data.signedIn ? persistedMode : localMode;
  const messageMode = COUNCIL_MODES.find((m) => m.id === activeMode) ?? COUNCIL_MODES[0];
  const delegateOptions = data.heroes.filter((h) => h.id !== data.myHeroId);
  const chosenDelegate = delegateHeroId || data.myDelegation?.delegateHeroId || delegateOptions[0]?.id || "";

  async function act(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/council", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(json?.error ?? "The ledger didn't take that — try again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The ledger didn't take that — try again.");
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  function pickMode(mode: ModeId) {
    setLocalMode(mode);
    if (!data.signedIn) return;
    if (mode === "hero") {
      void act({ action: "delegate", mode: "hero", delegateHeroId: chosenDelegate, topic: issue?.topic ?? "general" });
    } else if (mode === "ai") {
      void act({ action: "delegate", mode: "ai", aiProxy, topic: issue?.topic ?? "general" });
    } else {
      void act({ action: "delegate", mode: "self", topic: issue?.topic ?? "general" });
    }
  }

  return (
    <MeyCard className="p-5 text-left sm:p-6" data-council-demo>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
          Your voice, your recall
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="council-issue" className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
            Issue
          </label>
          <MeySelect
            id="council-issue"
            value={issue?.slug ?? ""}
            onChange={(e) => setIssueSlug(e.target.value)}
            aria-label="Council issue"
          >
            {data.issues.map((i) => (
              <option key={i.slug} value={i.slug}>
                {i.title}
              </option>
            ))}
          </MeySelect>
        </div>
      </div>

      {issue && (
        <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <strong style={{ color: "var(--mey-text)" }}>{issue.title}.</strong> {issue.body}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="How to hold your voice">
        {COUNCIL_MODES.map((m) => {
          const on = m.id === activeMode;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={on}
              disabled={busy}
              onClick={() => pickMode(m.id)}
              className="rounded-full border px-4 py-1.5 text-xs transition-colors disabled:opacity-60"
              style={
                on
                  ? { background: "var(--mey-text)", color: "var(--mey-bg)", borderColor: "transparent" }
                  : { borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }
              }
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {data.signedIn && activeMode === "hero" && (
        <div className="mt-3 max-w-xs">
          <label htmlFor="council-delegate" className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
            Follow
          </label>
          <MeySelect
            id="council-delegate"
            value={chosenDelegate}
            onChange={(e) => {
              setDelegateHeroId(e.target.value);
              void act({ action: "delegate", mode: "hero", delegateHeroId: e.target.value, topic: issue?.topic ?? "general" });
            }}
          >
            {delegateOptions.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} {h.handle} — {h.town}
              </option>
            ))}
          </MeySelect>
        </div>
      )}
      {data.signedIn && activeMode === "ai" && (
        <div className="mt-3 max-w-xs">
          <label htmlFor="council-proxy" className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
            AI delegate
          </label>
          <MeySelect
            id="council-proxy"
            value={aiProxy}
            onChange={(e) => {
              setAiProxy(e.target.value);
              void act({ action: "delegate", mode: "ai", aiProxy: e.target.value, topic: issue?.topic ?? "general" });
            }}
          >
            {AI_PROXIES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </MeySelect>
        </div>
      )}

      <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }} aria-live="polite">
        {data.signedIn && activeMode === "hero"
          ? `Your voice stands with ${delegateOptions.find((h) => h.id === chosenDelegate)?.name ?? "a hero you trust"}. One tap recalls it — no five-year wait.`
          : messageMode.message}
      </p>

      {data.signedIn && issue ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
          <span className="font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
            For <strong style={{ color: "var(--mey-text)" }}>{issue.for}</strong> · Against{" "}
            <strong style={{ color: "var(--mey-text)" }}>{issue.against}</strong>
          </span>
          <span className="flex-1" />
          <button
            type="button"
            disabled={busy}
            onClick={() => void act({ action: "vote", issueSlug: issue.slug, choice: "for" })}
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
            style={
              issue.myChoice === "for"
                ? { background: "#16a34a" }
                : { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text)" }
            }
          >
            Vote for{issue.myChoice === "for" ? " ✓" : ""}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void act({ action: "vote", issueSlug: issue.slug, choice: "against" })}
            className="rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
            style={
              issue.myChoice === "against"
                ? { background: "var(--mey-danger)", color: "#ffffff" }
                : { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text)" }
            }
          >
            Against{issue.myChoice === "against" ? " ✓" : ""}
          </button>
          {issue.myChoice && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ action: "vote", issueSlug: issue.slug, choice: null })}
              className="text-xs underline underline-offset-4 disabled:opacity-60"
              style={{ color: "var(--mey-text-muted)" }}
            >
              Clear vote
            </button>
          )}
        </div>
      ) : (
        <p className="mt-3 text-xs" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=/council" className="underline underline-offset-4">
            Take a seat
          </Link>{" "}
          to vote for real — tallies are live from the roll.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
    </MeyCard>
  );
}
