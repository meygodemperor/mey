"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput } from "@meymatrix/ui";
import type { AllianceData } from "@/lib/board-types";

/**
 * Alliance comms threads (PLAN §7): how local agencies talk to one
 * another and coordinate action — one thread per alliance.
 */
export default function AllianceThreads({ data }: { data: AllianceData }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  async function post(allianceId: string) {
    const body = (drafts[allianceId] ?? "").trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/alliance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "post", allianceId, body }),
      });
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) throw new Error(typeof json?.error === "string" ? json.error : "That didn't post.");
      setDrafts({ ...drafts, [allianceId]: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't post.");
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  if (data.alliances.length === 0) return null;

  return (
    <div className="mx-auto mt-6 grid w-full max-w-4xl gap-4" data-alliance-threads>
      <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
        Agencies coordinating · comms threads
      </p>
      {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}
      {data.alliances.map((a) => {
        const posts = data.postsByAlliance[a.id] ?? [];
        return (
          <MeyCard key={a.id} className="p-5 text-left">
            <p className="font-semibold" style={{ color: "var(--mey-text)" }}>{a.name}</p>
            {a.purpose && <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{a.purpose}</p>}
            <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
              {a.members} member agenc{a.members === 1 ? "y" : "ies"} · {posts.length} message{posts.length === 1 ? "" : "s"}
            </p>
            {posts.length > 0 ? (
              <ul className="mt-3 grid gap-2 border-t pt-3" style={{ borderColor: "var(--mey-line)" }}>
                {posts.map((p) => (
                  <li key={p.id} className="text-sm">
                    <strong style={{ color: "var(--mey-text)" }}>{p.heroName}</strong>{" "}
                    <span style={{ color: "var(--mey-text-muted)" }}>{p.body}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 border-t pt-3 text-sm" style={{ borderColor: "var(--mey-line)", color: "var(--mey-text-muted)" }}>
                Quiet so far — the first message opens coordination.
              </p>
            )}
            {data.signedIn ? (
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void post(a.id); }}>
                <MeyInput
                  value={drafts[a.id] ?? ""}
                  onChange={(e) => setDrafts({ ...drafts, [a.id]: e.target.value })}
                  placeholder={`Speak to ${a.name}…`}
                  aria-label={`Message ${a.name}`}
                  className="flex-1"
                />
                <MeyButton type="submit" size="sm" disabled={busy || !(drafts[a.id] ?? "").trim()}>Post</MeyButton>
              </form>
            ) : (
              <p className="mt-3 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                <Link href="/login?next=/alliance" className="underline underline-offset-4">Take a seat</Link> to join the thread.
              </p>
            )}
          </MeyCard>
        );
      })}
    </div>
  );
}
