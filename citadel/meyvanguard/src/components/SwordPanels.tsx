"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTextarea, MeyWeightExplorer } from "@meymatrix/ui";
import { signOut } from "@meymatrix/auth/client";
import type { MyWeightView, SwordData, VoteChoice } from "@/lib/board-types";

type OpenFactor = { slug: string; title: string; factors: MyWeightView };

/**
 * Sword panels (PLAN §7 Sword, P3): Voice (weight explorers, delegations,
 * AI proxy config), Record (mandates, opportunities), Account (profile,
 * birth year, POPIA export/delete). Presentational state lives here;
 * every write goes through /api/proxy, /api/account, /api/council.
 */
export default function SwordPanels({
  data,
  openFactors,
  topics,
}: {
  data: SwordData;
  openFactors: OpenFactor[];
  topics: string[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const account = data.account;
  const proxy = data.proxy;

  async function act(url: string, body: Record<string, unknown>, success?: string): Promise<Record<string, unknown> | null> {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) throw new Error(typeof json?.error === "string" ? json.error : "That didn't take — try again.");
      if (success) setNotice(success);
      return json;
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't take — try again.");
      return null;
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  const heading = "font-mono text-[10px] uppercase tracking-[0.25em]" as const;

  return (
    <div className="grid gap-4" data-sword-panels>
      {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}
      {notice && <p className="text-sm font-medium" style={{ color: "var(--mey-accent2)" }} role="status">{notice}</p>}

      {/* Voice */}
      <MeyCard className="p-5 text-left sm:p-6">
        <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Voice · your weight, live</p>
        {openFactors.length === 0 ? (
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>No open matters right now — your weight explorer lights up per matter.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {openFactors.map((f) => (
              <div key={f.slug}>
                <Link href={`/council?issue=${f.slug}`} className="text-sm font-semibold underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>
                  {f.title}
                </Link>
                <div className="mt-1 max-w-sm">
                  <MeyWeightExplorer factors={f.factors} voterLabel="Your weight here" />
                  <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>{f.factors.stakeReason}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {data.delegations.length > 0 && (
          <div className="mt-5 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
            <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Delegations I have made</p>
            <ul className="mt-2 grid gap-1.5 text-sm">
              {data.delegations.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2" style={{ color: "var(--mey-text-muted)" }}>
                  <span>
                    <strong style={{ color: "var(--mey-text)" }}>{d.topic}</strong> —{" "}
                    {d.mode === "hero" ? `with ${d.delegateName ?? "a hero"}` : d.mode === "ai" ? `AI proxy ${d.aiProxy}` : "your own vote"}
                  </span>
                  <span className="flex-1" />
                  <button type="button" disabled={busy}
                    onClick={() => void act("/api/council", { action: "revoke", topic: d.topic }, "Delegation revoked.")}
                    className="underline underline-offset-4 disabled:opacity-60">Revoke</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </MeyCard>

      {/* Proxy */}
      {proxy && (
        <MeyCard className="p-5 text-left sm:p-6">
          <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Your AI proxy · rule-based</p>
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Your proxy votes only from positions you record below — topic by topic — explains why, and abstains rather than guess.
            It never holds office. Learning suggestions from your manual votes wait here for your approval.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm" style={{ color: "var(--mey-text)" }}>
              <input
                type="checkbox" checked={proxy.enabled} disabled={busy}
                onChange={(e) => { void act("/api/proxy", { action: "set-enabled", enabled: e.target.checked }, e.target.checked ? "Proxy on — it will vote from your recorded positions." : "Proxy off."); }}
              />
              Proxy enabled
            </label>
          </div>
          <form className="mt-3 grid gap-2" onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void act("/api/proxy", { action: "set-values", valuesText: String(fd.get("valuesText") ?? "") }, "Values saved.");
          }}>
            <MeyLabel htmlFor="proxy-values">Your standing values (plain words)</MeyLabel>
            <MeyTextarea id="proxy-values" name="valuesText" rows={2} defaultValue={proxy.valuesText} placeholder="e.g. Fix water first; never spend community money without a vote." />
            <div><MeyButton type="submit" size="sm" disabled={busy}>Save values</MeyButton></div>
          </form>

          <form className="mt-4 grid gap-2 border-t pt-4" style={{ borderColor: "var(--mey-line)" }} onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const positions: Record<string, VoteChoice> = {};
            for (const t of topics) {
              const v = String(fd.get(`pos-${t}`) ?? "");
              if (v === "for" || v === "against" || v === "abstain") positions[t] = v;
            }
            void act("/api/proxy", { action: "set-positions", positions }, "Positions saved — your proxy acts on these, nothing else.");
          }}>
            <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Recorded positions by topic</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {topics.map((t) => (
                <label key={t} className="grid gap-1 text-xs capitalize" style={{ color: "var(--mey-text-muted)" }}>
                  {t}
                  <MeySelect name={`pos-${t}`} defaultValue={proxy.topicPositions[t] ?? ""} aria-label={`Position on ${t}`}>
                    <option value="">No position — abstain</option>
                    <option value="for">For</option>
                    <option value="against">Against</option>
                    <option value="abstain">Always abstain</option>
                  </MeySelect>
                </label>
              ))}
            </div>
            <div><MeyButton type="submit" size="sm" disabled={busy}>Save positions</MeyButton></div>
          </form>

          {proxy.suggestions.length > 0 && (
            <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
              <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Learning suggestions — your call</p>
              <ul className="mt-2 grid gap-2">
                {proxy.suggestions.map((s, i) => (
                  <li key={`${s.topic}-${i}`} className="flex flex-wrap items-center gap-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                    <span>
                      You've voted <strong style={{ color: "var(--mey-text)" }}>{s.choice}</strong> on <strong style={{ color: "var(--mey-text)" }}>{s.topic}</strong> {s.basedOn}× against your recorded position.
                    </span>
                    <span className="flex-1" />
                    <button type="button" disabled={busy} className="underline underline-offset-4 disabled:opacity-60"
                      onClick={() => void act("/api/proxy", { action: "approve-suggestion", index: i }, "Position updated.")}>Adopt</button>
                    <button type="button" disabled={busy} className="underline underline-offset-4 disabled:opacity-60"
                      onClick={() => void act("/api/proxy", { action: "dismiss-suggestion", index: i }, "Dismissed.")}>Dismiss</button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {proxy.publicProxies.length > 0 && (
            <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
              <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Public proxies you can delegate to</p>
              <ul className="mt-2 grid gap-1.5 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {proxy.publicProxies.map((p) => (
                  <li key={p.slug}><strong style={{ color: "var(--mey-text)" }}>{p.label}</strong> — {p.description}</li>
                ))}
              </ul>
              <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Lend your voice to one from the Council, per topic.</p>
            </div>
          )}
        </MeyCard>
      )}

      {/* Record */}
      <div className="grid gap-4 sm:grid-cols-2">
        <MeyCard className="p-5 text-left">
          <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Mandates I own</p>
          {data.mandates.length === 0 ? (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>No live mandates. Pass a matter and own its execution here.</p>
          ) : (
            <ul className="mt-2 grid gap-1.5 text-sm">
              {data.mandates.map((m) => (
                <li key={m.slug}>
                  <Link href={`/council?issue=${m.slug}`} className="underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>
                    {m.title}
                  </Link>{" "}
                  <span style={{ color: "var(--mey-text-muted)" }}>· {m.executionStatus?.replace("_", " ") ?? "mandated"}</span>
                </li>
              ))}
            </ul>
          )}
        </MeyCard>
        <MeyCard className="p-5 text-left">
          <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Calls I'm in</p>
          {data.myOpportunities.length === 0 ? (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Nothing yet — <Link href="/call" className="underline underline-offset-4">answer a Call</Link> or raise a need.
            </p>
          ) : (
            <ul className="mt-2 grid gap-1.5 text-sm">
              {data.myOpportunities.map((o) => (
                <li key={o.id}>
                  <Link href={`/call/${o.id}`} className="underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>{o.title}</Link>{" "}
                  <span style={{ color: "var(--mey-text-muted)" }}>· {o.role} · {o.status.replace("_", " ")}</span>
                </li>
              ))}
            </ul>
          )}
        </MeyCard>
      </div>

      {/* Account */}
      {account && (
        <MeyCard className="p-5 text-left sm:p-6">
          <p className={heading} style={{ color: "var(--mey-text-muted)" }}>Account · your stuff</p>
          <form className="mt-3 grid gap-3" onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const birthRaw = String(fd.get("birthYear") ?? "").trim();
            void act("/api/account", {
              action: "complete-profile",
              name: String(fd.get("name") ?? ""),
              handle: String(fd.get("handle") ?? ""),
              birthYear: birthRaw ? Number(birthRaw) : null,
              province: String(fd.get("province") ?? ""),
              city: String(fd.get("city") ?? ""),
              suburb: String(fd.get("suburb") ?? ""),
              publicBio: String(fd.get("publicBio") ?? ""),
              showHandleOnly: fd.get("showHandleOnly") === "on",
            }, "Account saved.");
          }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Display name
                <MeyInput name="name" defaultValue={account.name} /></label>
              <label className="grid gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Handle
                <MeyInput name="handle" defaultValue={account.handle} /></label>
              <label className="grid gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Birth year (band shown: {account.ageYears < 18 ? "14–17" : "18+"})
                <MeyInput name="birthYear" type="number" min={1900} max={2100} defaultValue={account.birthYear ?? ""} placeholder="Year only" /></label>
              <label className="grid gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Public bio
                <MeyInput name="publicBio" defaultValue={account.publicBio} placeholder="One line, for the roll" /></label>
              <label className="grid gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Province
                <MeyInput name="province" defaultValue={account.province} placeholder="Western Cape" /></label>
              <label className="grid gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>City
                <MeyInput name="city" defaultValue={account.city} placeholder="Cape Town" /></label>
              <label className="grid gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Suburb / area
                <MeyInput name="suburb" defaultValue={account.suburb} placeholder="Observatory" /></label>
              <label className="flex items-end gap-2 pb-2 text-sm" style={{ color: "var(--mey-text)" }}>
                <input type="checkbox" name="showHandleOnly" defaultChecked={account.showHandleOnly} />
                Show my handle, not my name (pseudonymous)
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <MeyButton type="submit" size="sm" disabled={busy}>Save account</MeyButton>
              {account.appAdmin && (
                <span className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
                  App-admin office · actions are logged in the archive
                </span>
              )}
            </div>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
            <MeyButton
              size="sm" disabled={busy}
              style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}
              onClick={async () => {
                const res = await act("/api/account", { action: "export" });
                if (res?.ok) {
                  const blob = new Blob([JSON.stringify(res, null, 2)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "meyvanguard-my-record.json";
                  a.click();
                  URL.revokeObjectURL(url);
                }
              }}
            >
              Export my record (JSON)
            </MeyButton>
            <button
              type="button" disabled={busy}
              className="text-sm underline underline-offset-4 disabled:opacity-60" style={{ color: "var(--mey-danger)" }}
              onClick={async () => {
                if (!window.confirm("Delete your hero profile and your record? This cannot be undone.")) return;
                const res = await act("/api/account", { action: "delete-me" });
                if (res?.ok) {
                  await signOut();
                  router.push("/");
                  router.refresh();
                }
              }}
            >
              Delete my account…
            </button>
          </div>
        </MeyCard>
      )}
    </div>
  );
}
