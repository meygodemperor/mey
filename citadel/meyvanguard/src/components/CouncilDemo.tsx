"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyAcademyContextCard, MeyArchiveTimeline, MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTallyBar, MeyTextarea, MeyWeightExplorer } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import { matchGuides } from "@meymatrix/academy";
import { COUNCIL_MODES } from "@/lib/landing";
import { GUIDES } from "@/lib/academy-content";
import type { CouncilData, VoteChoice } from "@/lib/board-types";

type ModeId = (typeof COUNCIL_MODES)[number]["id"];

/**
 * CouncilDemo — the Council seat (PLAN §7/§8): matters decided by
 * weighted liquid voting (@meymatrix/gov, WEIGHT_POLICY_V1), per-topic
 * revocable delegations to heroes or AI proxies, realtime debate,
 * instant proposals with scope/basis/type, mandate execution tracking
 * after a pass, and the hash-chained decision archive. The symbolic
 * Avatar seat holds no powers here — close is proposer or app-admin.
 */
export default function CouncilDemo({ data, selectedSlug }: { data: CouncilData; selectedSlug?: string }) {
  const router = useRouter();
  const firstOpen = data.issues.find((i) => i.status === "open") ?? data.issues[0];
  const [issueSlug, setIssueSlug] = useState(selectedSlug ?? firstOpen?.slug ?? "");
  const [delegateHeroId, setDelegateHeroId] = useState<string>("");
  const [aiProxy, setAiProxy] = useState<string>("steward");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [postBody, setPostBody] = useState("");
  const [propose, setPropose] = useState({
    title: "", body: "", topic: "general", realm: "community", constitutional: false,
    matterType: "advisory", authorityBasis: "community-voice", scope: "national",
    topicTags: "", adultReserved: false, disclosure: "", closesInDays: "14",
  });
  const [declareInterest, setDeclareInterest] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const issue = data.issues.find((i) => i.slug === issueSlug) ?? firstOpen;
  const topicDelegation = data.myDelegations.find((d) => d.topic === (issue?.topic ?? "general"));
  const persistedMode: ModeId = topicDelegation?.mode === "hero" ? "hero" : topicDelegation?.mode === "ai" ? "ai" : "vote";
  const messageMode = COUNCIL_MODES.find((m) => m.id === persistedMode) ?? COUNCIL_MODES[0];
  const delegateOptions = data.heroes.filter((h) => h.id !== data.myHeroId);
  const chosenDelegate = delegateHeroId || topicDelegation?.delegateHeroId || delegateOptions[0]?.id || "";
  const decision = data.decisions.find((d) => d.issueSlug === issue?.slug);
  const posts = issue ? (data.postsByIssue[issue.id] ?? []) : [];
  const isOpen = issue?.status === "open";
  const canClose = !!issue && isOpen && (issue.proposerId === data.myHeroId || data.isAdmin);
  const canManageMandate = !!issue && issue.status === "closed" &&
    (issue.ownerHeroId === data.myHeroId || issue.proposerId === data.myHeroId || data.isAdmin);
  const contextGuides = issue
    ? matchGuides(GUIDES, { surface: "council/vote", tags: [issue.topic, ...(issue.topicTags ?? [])] }, 3)
    : [];

  const [channelSuffix] = useState(() => Math.random().toString(36).slice(2, 8));

  // Realtime debate thread for the selected issue.
  useEffect(() => {
    if (!issue || !data.signedIn) return;
    const sb = getBrowserClient();
    const unsubscribe = subscribeTableChanges(sb, {
      table: "meyvanguard_issue_posts",
      channelName: `meyvanguard-debate-${issue.id}-${channelSuffix}`,
      onEvent: (change) => {
        if (change.record.issue_id === issue.id) router.refresh();
      },
    });
    return unsubscribe;
  }, [issue?.id, data.signedIn, router, channelSuffix]);

  async function act(body: Record<string, unknown>, success?: string): Promise<Record<string, unknown> | null> {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/council", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) throw new Error(typeof json?.error === "string" ? json.error : "The ledger didn't take that — try again.");
      if (success) setNotice(success);
      return json;
    } catch (err) {
      setError(err instanceof Error ? err.message : "The ledger didn't take that — try again.");
      return null;
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  function pickMode(mode: ModeId) {
    if (!data.signedIn || !issue) return;
    if (mode === "hero") {
      void act({ action: "delegate", mode: "hero", delegateHeroId: chosenDelegate, topic: issue.topic }, `Your voice on ${issue.topic} stands with a hero you trust.`);
    } else if (mode === "ai") {
      void act({ action: "delegate", mode: "ai", aiProxy, topic: issue.topic }, `Your voice on ${issue.topic} is lent to an AI proxy.`);
    } else {
      void act({ action: "revoke", topic: issue.topic }, "Revoked — your voice is your own again.");
    }
  }

  const turnout = issue?.turnoutWeight ?? 0;
  const bar = (v: number) => (turnout > 0 ? `${Math.max(2, Math.round((v / turnout) * 100))}%` : "0%");
  const pill = (on: boolean): React.CSSProperties =>
    on
      ? { background: "var(--mey-text)", color: "var(--mey-bg)", borderColor: "transparent" }
      : { borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" };

  return (
    <div className="grid gap-4" data-council-board>
      {contextGuides.length > 0 && (
        <MeyAcademyContextCard
          title="Before you vote — relevant guidance"
          items={contextGuides.map((g) => ({ title: `${g.title} · ${g.minutes} min`, href: "/academy" }))}
        />
      )}
      <MeyCard className="p-5 text-left sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
            Your voice, your recall
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor="council-issue" className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
              Issue
            </label>
            <MeySelect id="council-issue" value={issue?.slug ?? ""} onChange={(e) => setIssueSlug(e.target.value)} aria-label="Council issue">
              {data.issues.map((i) => (
                <option key={i.slug} value={i.slug}>
                  {i.title}{i.status === "closed" ? " — closed" : ""}
                </option>
              ))}
            </MeySelect>
          </div>
        </div>

        {issue && (
          <>
            <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              <strong style={{ color: "var(--mey-text)" }}>{issue.title}.</strong> {issue.body}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em]">
              <span className="rounded-full border px-2 py-0.5" style={{ borderColor: "var(--mey-line-strong)", color: "var(--dir-accent)" }}>
                {issue.realm === "party" ? "Party Realm · equal" : "Community Realm · weighted"}
              </span>
              <span className="rounded-full border px-2 py-0.5" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                Topic · {issue.topic}
              </span>
              {issue.constitutional && (
                <span className="rounded-full border px-2 py-0.5" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                  Constitutional · ⅔ to carry
                </span>
              )}
              <span className="rounded-full border px-2 py-0.5" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                {issue.scopeLabel}
              </span>
              <span className="rounded-full border px-2 py-0.5" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                {issue.matterType === "treasury" ? "Treasury" : issue.matterType === "binding-movement" ? "Binding" : issue.matterType === "constitutional" ? "Constitutional" : "Advisory"}
                {" · "}
                {issue.authorityBasis === "movement-binding" ? "binds the movement" : issue.authorityBasis === "open-position" ? "open position" : "community mandate"}
              </span>
              {issue.adultReserved && (
                <span className="rounded-full border px-2 py-0.5" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                  Adult-reserved
                </span>
              )}
              <span className="rounded-full border px-2 py-0.5" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                {issue.status === "closed"
                  ? `Closed · ${decision?.outcome ?? "decided"}`
                  : issue.closesAt
                    ? `Closes ${new Date(issue.closesAt).toLocaleDateString("en-ZA")}`
                    : "Open"}
              </span>
            </div>

            {/* Weighted tally (gov engine, WEIGHT_POLICY_V1) */}
            <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
              <MeyTallyBar forW={issue.forWeight} againstW={issue.againstWeight} abstainW={issue.abstainWeight} />
              <p className="mt-2 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                {issue.participants} participants · turnout {issue.turnoutWeight} weight ({issue.delegatedWeight} delegated) ·{" "}
                <strong style={{ color: issue.quorumMet ? "#16a34a" : "var(--mey-text)" }}>
                  quorum {issue.quorumMet ? "met" : "not yet"} — {issue.participants}/{issue.quorumParticipants} people needed
                </strong>
              </p>
              {data.signedIn && issue.myFactors && (
                <div className="mt-3 max-w-md">
                  <MeyWeightExplorer
                    factors={issue.myFactors}
                    voterLabel="Your weight on this matter"
                  />
                  <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                    {issue.myFactors.stakeReason}
                    {issue.myFactors.competenceActs > 0 ? ` ${issue.myFactors.competenceActs} verified act(s) in this domain.` : ""}
                  </p>
                </div>
              )}
              {issue.status === "closed" && decision && (
                <div className="mt-2">
                  <p className="text-sm font-semibold" style={{ color: "var(--mey-text)" }} role="status">
                    Decided: {decision.outcome}. {decision.reason}
                    {decision.snapshotHash ? (
                      <span className="ml-2 font-mono text-[11px] font-normal" style={{ color: "var(--mey-text-muted)" }}>
                        archive #{decision.snapshotHash.slice(0, 10)}
                      </span>
                    ) : null}{" "}
                    <Link href="/council/archive" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Open the archive</Link>
                  </p>
                  {/* Mandate & execution (PLAN §8.5) */}
                  <div className="mt-3 rounded-lg border p-3" style={{ borderColor: "var(--mey-line)" }}>
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>
                      Mandate · execution
                    </p>
                    {decision.outcome === "passed" ? (
                      <>
                        <p className="mt-1 text-sm" style={{ color: "var(--mey-text)" }}>
                          Owner: <strong>{issue.ownerName ?? "the proposer"}</strong>
                          {issue.executionStatus ? ` · status: ${issue.executionStatus.replace("_", " ")}` : ""}
                        </p>
                        {issue.executionNote && (
                          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{issue.executionNote}</p>
                        )}
                        {canManageMandate && (
                          <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            void act({
                              action: "mandate-update",
                              issueSlug: issue.slug,
                              executionStatus: String(fd.get("executionStatus") ?? "in_progress"),
                              executionNote: String(fd.get("executionNote") ?? ""),
                            }, "Mandate updated — recorded in the open.");
                          }}>
                            <label className="grid gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                              Status
                              <MeySelect name="executionStatus" defaultValue={issue.executionStatus ?? "mandated"} aria-label="Execution status">
                                <option value="mandated">Mandated</option>
                                <option value="in_progress">In progress</option>
                                <option value="done">Done</option>
                                <option value="failed_openly">Failed — openly</option>
                              </MeySelect>
                            </label>
                            <label className="grid min-w-52 flex-1 gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                              Update note
                              <MeyInput name="executionNote" defaultValue={issue.executionNote} placeholder="What's happening…" aria-label="Execution update note" />
                            </label>
                            <MeyButton type="submit" size="sm" disabled={busy}>Save update</MeyButton>
                          </form>
                        )}
                      </>
                    ) : (
                      <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                        This matter did not pass — no mandate was issued.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Voting */}
            {data.signedIn && isOpen ? (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
                <span className="font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>Your vote</span>
                {(["for", "against", "abstain"] as VoteChoice[]).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    disabled={busy}
                    onClick={() => void act({ action: "vote", issueSlug: issue.slug, choice, declaredInterest: declareInterest })}

                    className="rounded-full px-4 py-1.5 text-xs font-semibold capitalize disabled:opacity-60"
                    style={
                      issue.myChoice === choice
                        ? { background: choice === "against" ? "var(--mey-danger)" : choice === "for" ? "#16a34a" : "var(--mey-text)", color: "#ffffff" }
                        : { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text)" }
                    }
                  >
                    {choice}{issue.myChoice === choice ? " ✓" : ""}
                  </button>
                ))}
                {issue.myChoice && (
                  <button type="button" disabled={busy} onClick={() => void act({ action: "vote", issueSlug: issue.slug, choice: null })}
                    className="text-xs underline underline-offset-4 disabled:opacity-60" style={{ color: "var(--mey-text-muted)" }}>
                    Clear vote
                  </button>
                )}
                <label className="flex items-center gap-1.5 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  <input type="checkbox" checked={declareInterest} onChange={(e) => setDeclareInterest(e.target.checked)} />
                  I have an interest — abstain &amp; declare
                </label>
                <span className="flex-1" />
                {canClose && (
                  <button type="button" disabled={busy} onClick={() => void act({ action: "close", issueSlug: issue.slug, reason: "Closed into the archive." })}
                    className="rounded-full border px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                    style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}>
                    Close &amp; decide
                  </button>
                )}
              </div>
            ) : data.signedIn ? (
              <p className="mt-3 text-xs" style={{ color: "var(--mey-text-muted)" }}>This issue is closed — its decision stands in the ledger below.</p>
            ) : (
              <p className="mt-3 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                <Link href="/login?next=/council" className="underline underline-offset-4">Take a seat</Link> to vote for real — tallies are live from the roll.
              </p>
            )}

            {/* Delegation for this issue's topic */}
            <div className="mt-5 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>
                Your voice on {issue.topic} · {topicDelegation ? (topicDelegation.mode === "hero" ? `with ${topicDelegation.delegateName ?? "a hero"}` : topicDelegation.mode === "ai" ? `AI · ${topicDelegation.aiProxy}` : "your own") : "your own"}
              </p>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="How to hold your voice">
                {COUNCIL_MODES.filter((m) => m.id !== "hold").map((m) => {
                  const on = m.id === persistedMode;
                  return (
                    <button key={m.id} type="button" aria-pressed={on} disabled={busy || !data.signedIn}
                      onClick={() => pickMode(m.id)}
                      className="rounded-full border px-4 py-1.5 text-xs transition-colors disabled:opacity-60"
                      style={pill(on)}>
                      {m.label}
                    </button>
                  );
                })}
                {!data.signedIn && (
                  <Link href="/login?next=/council" className="rounded-full border px-4 py-1.5 text-xs" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                    Sign in to delegate
                  </Link>
                )}
              </div>
              {data.signedIn && persistedMode === "hero" && (
                <div className="mt-3 max-w-xs">
                  <label htmlFor="council-delegate" className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>Follow</label>
                  <MeySelect id="council-delegate" value={chosenDelegate}
                    onChange={(e) => { setDelegateHeroId(e.target.value); void act({ action: "delegate", mode: "hero", delegateHeroId: e.target.value, topic: issue.topic }); }}>
                    {delegateOptions.map((h) => (
                      <option key={h.id} value={h.id}>{h.name} {h.handle} — {h.town} · rank {h.rank}</option>
                    ))}
                  </MeySelect>
                </div>
              )}
              {data.signedIn && persistedMode === "ai" && (
                <div className="mt-3 max-w-xs">
                  <label htmlFor="council-proxy" className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>AI delegate</label>
                  <MeySelect id="council-proxy" value={aiProxy}
                    onChange={(e) => { setAiProxy(e.target.value); void act({ action: "delegate", mode: "ai", aiProxy: e.target.value, topic: issue.topic }); }}>
                    {data.proxies.map((p) => (
                      <option key={p.slug} value={p.slug}>{p.label}</option>
                    ))}
                  </MeySelect>
                </div>
              )}
              <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }} aria-live="polite">
                {data.signedIn && persistedMode === "hero"
                  ? `Your voice stands with ${delegateOptions.find((h) => h.id === chosenDelegate)?.name ?? "a hero you trust"}. One tap recalls it — no five-year wait.`
                  : messageMode.message}
              </p>
              {data.myDelegations.length > 0 && (
                <ul className="mt-3 grid gap-1.5">
                  {data.myDelegations.map((d) => (
                    <li key={d.id} className="flex flex-wrap items-center gap-2 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                      <span>
                        <strong style={{ color: "var(--mey-text)" }}>{d.topic}</strong> —{" "}
                        {d.mode === "hero" ? `with ${d.delegateName ?? "a hero"}` : d.mode === "ai" ? `AI proxy ${d.aiProxy}` : "your own vote"}
                      </span>
                      <span className="flex-1" />
                      <button type="button" disabled={busy} onClick={() => void act({ action: "revoke", topic: d.topic }, "Revoked.")}
                        className="underline underline-offset-4 disabled:opacity-60">Revoke</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* AI proxy inspector */}
            {issue && data.proxies.length > 0 && (
              <div className="mt-5 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>
                  AI proxies — inspectable record on this issue
                </p>
                <ul className="mt-2 grid gap-1.5 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {data.proxies.map((p) => (
                    <li key={p.slug}>
                      <strong style={{ color: "var(--mey-text)" }}>{p.label}</strong> — {p.description}{" "}
                      <span className="font-mono">· stands: {p.positions[issue.id] ?? "no recorded position"}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Debate thread */}
            <div className="mt-5 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>
                Debate · {posts.length}
              </p>
              {posts.length === 0 ? (
                <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>No-one has spoken yet. The floor is open.</p>
              ) : (
                <ul className="mt-2 grid gap-2">
                  {posts.map((p) => (
                    <li key={p.id} className="text-sm">
                      <strong style={{ color: "var(--mey-text)" }}>{p.heroName}</strong>{" "}
                      <span style={{ color: "var(--mey-text-muted)" }}>{p.body}</span>
                    </li>
                  ))}
                </ul>
              )}
              {data.signedIn ? (
                <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!postBody.trim()) return; void act({ action: "post", issueSlug: issue.slug, body: postBody.trim() }).then((r) => { if (r) setPostBody(""); }); }}>
                  <MeyInput value={postBody} onChange={(e) => setPostBody(e.target.value)} placeholder="Speak to the issue…" aria-label="Debate post" className="flex-1" />
                  <MeyButton type="submit" size="sm" disabled={busy || !postBody.trim()}>Post</MeyButton>
                </form>
              ) : (
                <p className="mt-3 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  <Link href="/login?next=/council" className="underline underline-offset-4">Take a seat</Link> to join the debate.
                </p>
              )}
            </div>
          </>
        )}

        {notice && <p className="mt-3 text-sm font-medium" style={{ color: "var(--mey-accent2)" }} role="status">{notice}</p>}
        {error && <p role="alert" className="mt-3 text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}
      </MeyCard>

      {/* My delegations are above; propose + ledger below */}
      {data.signedIn && (
        <MeyCard className="p-5 text-left sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Propose an issue</p>
          <form className="mt-3 grid gap-3" onSubmit={(e) => {
            e.preventDefault();
            const [scopeType, scopeId] = propose.scope === "national"
              ? ["national", null] as const
              : propose.scope.split(":", 2) as unknown as [string, string];
            void act({
              action: "propose",
              title: propose.title, body: propose.body, topic: propose.topic, realm: propose.realm,
              matterType: propose.constitutional ? "constitutional" : propose.matterType,
              authorityBasis: propose.authorityBasis,
              scopeType, scopeId,
              topicTags: propose.topicTags.split(",").map((t) => t.trim()).filter(Boolean),
              adultReserved: propose.adultReserved,
              disclosure: propose.disclosure,
              closesInDays: Number(propose.closesInDays) || 14,
            }).then((r) => {
              if (r && typeof r.slug === "string") {
                setIssueSlug(r.slug);
                setPropose({
                  title: "", body: "", topic: "general", realm: "community", constitutional: false,
                  matterType: "advisory", authorityBasis: "community-voice", scope: "national",
                  topicTags: "", adultReserved: false, disclosure: "", closesInDays: "14",
                });
              }
            });
          }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="propose-title">Title</MeyLabel>
                <MeyInput id="propose-title" value={propose.title} onChange={(e) => setPropose({ ...propose, title: e.target.value })} placeholder="Open the ward budget ledger" required />
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="propose-topic">Topic</MeyLabel>
                <MeyInput id="propose-topic" value={propose.topic} onChange={(e) => setPropose({ ...propose, topic: e.target.value })} list="council-topics" />
                <datalist id="council-topics">{data.topics.map((t) => <option key={t} value={t} />)}</datalist>
              </div>
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="propose-body">The issue, plainly</MeyLabel>
              <MeyTextarea id="propose-body" rows={3} value={propose.body} onChange={(e) => setPropose({ ...propose, body: e.target.value })} placeholder="What should the ward decide, and what does it cost?" required />
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="propose-realm">Realm</MeyLabel>
                <MeySelect id="propose-realm" value={propose.realm} onChange={(e) => setPropose({ ...propose, realm: e.target.value, authorityBasis: e.target.value === "party" ? "movement-binding" : propose.authorityBasis })}>
                  <option value="community">Community — weighted 1–100</option>
                  <option value="party">Party — equal votes</option>
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="propose-scope">Scope</MeyLabel>
                <MeySelect id="propose-scope" value={propose.scope} onChange={(e) => setPropose({ ...propose, scope: e.target.value })}>
                  <option value="national">South Africa (national)</option>
                  {data.scopes.agencies.map((a) => (<option key={a.id} value={`agency:${a.id}`}>{a.name}</option>))}
                  {data.scopes.alliances.map((a) => (<option key={a.id} value={`alliance:${a.id}`}>{a.name} (alliance)</option>))}
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="propose-type">Type</MeyLabel>
                <MeySelect id="propose-type" value={propose.matterType} onChange={(e) => setPropose({ ...propose, matterType: e.target.value })}>
                  <option value="advisory">Advisory</option>
                  <option value="binding-movement">Binding on the movement</option>
                  <option value="treasury">Treasury (needs disclosure)</option>
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="propose-basis">Authority basis</MeyLabel>
                <MeySelect id="propose-basis" value={propose.authorityBasis} onChange={(e) => setPropose({ ...propose, authorityBasis: e.target.value })}>
                  <option value="movement-binding">Binding on the movement</option>
                  <option value="community-voice">Community mandate</option>
                  <option value="open-position">Open position (statement)</option>
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="propose-closes">Closes in</MeyLabel>
                <MeySelect id="propose-closes" value={propose.closesInDays} onChange={(e) => setPropose({ ...propose, closesInDays: e.target.value })}>
                  <option value="3">3 days</option>
                  <option value="7">7 days</option>
                  <option value="14">14 days</option>
                  <option value="30">30 days</option>
                </MeySelect>
              </div>
              <label className="flex items-center gap-2 pb-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                <input type="checkbox" checked={propose.constitutional} onChange={(e) => setPropose({ ...propose, constitutional: e.target.checked })} />
                Constitutional (⅔)
              </label>
              <label className="flex items-center gap-2 pb-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                <input type="checkbox" checked={propose.adultReserved} onChange={(e) => setPropose({ ...propose, adultReserved: e.target.checked })} />
                Adult-reserved
              </label>
              <MeyButton type="submit" size="sm" disabled={busy}>Propose</MeyButton>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="propose-tags">Topic tags (comma-separated)</MeyLabel>
                <MeyInput id="propose-tags" value={propose.topicTags} onChange={(e) => setPropose({ ...propose, topicTags: e.target.value })} placeholder="water, tariffs, clinic" />
              </div>
              {(propose.matterType === "treasury" || propose.constitutional) && (
                <div className="grid gap-1.5">
                  <MeyLabel htmlFor="propose-disclosure">Disclosure (source · amount · purpose)</MeyLabel>
                  <MeyInput id="propose-disclosure" value={propose.disclosure} onChange={(e) => setPropose({ ...propose, disclosure: e.target.value })} placeholder="Community fund — R5,000 — water repairs" />
                </div>
              )}
            </div>
            <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
              Anyone can propose, instantly. Quorum is set by matter type (Clause 32). No vote may be bought,
              sold or traded (Clause 31.6). This platform never simulates or replaces a state election.
            </p>
          </form>
        </MeyCard>
      )}

      {data.decisions.length > 0 && (
        <MeyCard className="p-5 text-left sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Decision archive · hash-chained</p>
            <Link href="/council/archive" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Full archive &amp; export</Link>
          </div>
          <div className="mt-3">
            <MeyArchiveTimeline
              entries={data.decisions.slice(0, 8).map((d) => ({
                id: d.issueSlug,
                title: d.issueTitle,
                outcome: d.outcome,
                dateLabel: new Date(d.decidedAt).toLocaleDateString("en-ZA"),
                hashShort: d.snapshotHash ? d.snapshotHash.slice(0, 10) : undefined,
                href: `/council?issue=${d.issueSlug}`,
              }))}
            />
          </div>
        </MeyCard>
      )}
    </div>
  );
}
