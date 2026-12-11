"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyCard } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import type { SwordData } from "@/lib/board-types";

/**
 * SwordConsole — the signed-in hero's command console: deep-linked
 * counts, my council/squads/academy/agency, and the notification
 * centre (realtime, unread derived from read_at).
 */
export default function SwordConsole({ data }: { data: SwordData }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [channelSuffix] = useState(() => Math.random().toString(36).slice(2, 8));

  useEffect(() => {
    if (!data.heroId) return;
    const sb = getBrowserClient();
    const unsubscribe = subscribeTableChanges(sb, {
      table: "meyvanguard_notifications",
      channelName: `meyvanguard-sword-${data.heroId}-${channelSuffix}`,
      onEvent: (change) => {
        if (change.record.recipient_hero_id === data.heroId) router.refresh();
      },
    });
    return unsubscribe;
  }, [data.heroId, router, channelSuffix]);

  async function markRead(id?: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/sword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { action: "read", id } : { action: "read-all" }),
      });
      if (!res.ok) throw new Error("Couldn't mark that read.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't mark that read.");
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  const accent = "var(--dir-accent, #ff0066)";
  const heading = "font-mono text-[10px] uppercase tracking-[0.25em]";

  return (
    <div className="grid gap-4" data-sword-console>
      <div className="grid gap-3 sm:grid-cols-4">
        <MeyCard className="p-4 text-left">
          <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Open issues</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: accent }}>{data.counts.openIssues}</p>
          <Link href="/council" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Council →</Link>
        </MeyCard>
        <MeyCard className="p-4 text-left">
          <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Reviews due</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--mey-text)" }}>{data.counts.dueReviews}</p>
          <Link href="/academy?review=due" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Academy revisit →</Link>
        </MeyCard>
        <MeyCard className="p-4 text-left">
          <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Open reports{data.wardName ? ` · ${data.wardName}` : ""}</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--mey-text)" }}>{data.counts.openReportsWard}</p>
          <Link href={data.wardSlug ? `/agency?ward=${data.wardSlug}&status=reported` : "/agency"} className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Agency board →</Link>
        </MeyCard>
        <MeyCard className="p-4 text-left">
          <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Acts to verify</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--mey-text)" }}>{data.counts.pendingActs}</p>
          <Link href="/hero" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Endorse neighbours →</Link>
        </MeyCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MeyCard className="p-5 text-left sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Activity centre · {data.counts.unread} unread</p>
            {data.counts.unread > 0 && (
              <button type="button" disabled={busy} onClick={() => void markRead()} className="text-xs underline underline-offset-4 disabled:opacity-60">Mark all read</button>
            )}
          </div>
          {error && <p role="alert" className="mt-2 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p>}
          {data.notifications.length === 0 ? (
            <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Quiet here. Endorsements, squad posts, report moves and decisions ring this bell.
            </p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {data.notifications.map((n) => (
                <li key={n.id} className="flex items-start gap-2 border-t pt-2 text-sm" style={{ borderColor: "var(--mey-line)" }}>
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: n.read ? "transparent" : accent }} aria-hidden />
                  <span className="min-w-0 flex-1">
                    {n.link ? (
                      <Link href={n.link} className="hover:underline" style={{ color: "var(--mey-text)" }}>{n.subject}</Link>
                    ) : (
                      <span style={{ color: "var(--mey-text)" }}>{n.subject}</span>
                    )}{" "}
                    <span className="font-mono text-[10px]" style={{ color: "var(--mey-text-muted)" }}>{n.whenLabel}</span>
                  </span>
                  {!n.read && (
                    <button type="button" disabled={busy} onClick={() => void markRead(n.id)} className="shrink-0 text-xs underline underline-offset-4 disabled:opacity-60">Read</button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 border-t pt-3 text-xs" style={{ color: "var(--mey-text-muted)", borderColor: "var(--mey-line)" }}>
            {data.heroName} · rank {data.rank} · {data.points} pts · mustered{" "}
            {data.memberSince ? new Date(data.memberSince).toLocaleDateString("en-ZA") : "—"}
            {data.badges.filter((b) => b.earned).length > 0 && (
              <> · ◆ {data.badges.filter((b) => b.earned).map((b) => b.label).join(" · ")}</>
            )}
          </p>
        </MeyCard>

        <div className="grid gap-4">
          <MeyCard className="p-5 text-left sm:p-6">
            <p className={heading} style={{ color: "var(--mey-text-muted)" }}>My Council</p>
            {data.myVotes.length === 0 && data.delegations.length === 0 ? (
              <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                No votes or delegations yet. <Link href="/council" className="underline underline-offset-4">Take them up →</Link>
              </p>
            ) : (
              <ul className="mt-2 grid gap-1.5 text-sm">
                {data.myVotes.map((v) => (
                  <li key={v.slug}>
                    <Link href={`/council?issue=${v.slug}`} className="hover:underline" style={{ color: "var(--mey-text)" }}>{v.title}</Link>{" "}
                    <span className="font-mono text-[11px] uppercase" style={{ color: "var(--mey-text-muted)" }}>{v.choice}{v.status === "closed" ? " · closed" : ""}</span>
                  </li>
                ))}
                {data.delegations.map((d) => (
                  <li key={d.id} style={{ color: "var(--mey-text-muted)" }}>
                    <span className="font-mono text-[11px] uppercase">delegated · {d.topic}</span>{" "}
                    {d.mode === "hero" ? `with ${d.delegateName ?? "a hero"}` : d.mode === "ai" ? `AI ${d.aiProxy}` : "self"}
                  </li>
                ))}
              </ul>
            )}
            {data.openIssuesClosingSoon.length > 0 && (
              <p className="mt-3 border-t pt-3 text-xs" style={{ color: "var(--mey-text-muted)", borderColor: "var(--mey-line)" }}>
                Closing soon:{" "}
                {data.openIssuesClosingSoon.map((i, ix) => (
                  <span key={i.slug}>{ix > 0 ? " · " : ""}
                    <Link href={`/council?issue=${i.slug}`} className="underline underline-offset-4">{i.title}</Link>
                  </span>
                ))}
              </p>
            )}
          </MeyCard>

          <MeyCard className="p-5 text-left sm:p-6">
            <p className={heading} style={{ color: "var(--mey-text-muted)" }}>My Squads · Academy · Agency</p>
            <ul className="mt-2 grid gap-1.5 text-sm">
              {data.squads.map((s) => (
                <li key={s.id}>
                  <Link href={`/call/${s.id}`} className="hover:underline" style={{ color: "var(--mey-text)" }}>{s.name}</Link>{" "}
                  <span style={{ color: "var(--mey-text-muted)" }}>· {s.role}{s.lastActivity ? ` · thread ${s.lastActivity}` : ""}</span>
                </li>
              ))}
              <li style={{ color: "var(--mey-text-muted)" }}>
                Academy:{" "}
                {data.academy.continueN ? (
                  <Link href={`/academy?module=${data.academy.continueN}`} className="underline underline-offset-4" style={{ color: "var(--mey-text)" }}>
                    continue {data.academy.continueN} · {data.academy.continueTitle}
                  </Link>
                ) : (
                  "track complete"
                )}
                {" · "}{data.academy.dueReviews} reviews due · {data.academy.certificates} certificate(s) · {data.academy.trackPct}%
              </li>
              {data.reports.map((r) => (
                <li key={r.id} style={{ color: "var(--mey-text-muted)" }}>
                  {r.mine ? "Filed" : "Backed"} · {r.serviceName} ·{" "}
                  <span className="font-mono text-[11px] uppercase">{r.status}</span>{" "}
                  <span className="text-xs">— {r.detail.slice(0, 60)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-3 border-t pt-3 text-xs" style={{ borderColor: "var(--mey-line)" }}>
              <Link href="/hero" className="underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Hero</Link>
              <Link href="/academy" className="underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Academy</Link>
              <Link href="/call" className="underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Call</Link>
              <Link href="/alliance" className="underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Alliance</Link>
              <Link href="/agency" className="underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Agency</Link>
              <Link href="/council" className="underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Council</Link>
            </div>
          </MeyCard>
        </div>
      </div>
    </div>
  );
}
