"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import type { ReportStatus, ServiceLine, WardLine } from "@/lib/board-types";

/**
 * Agency board actions — backing repairs and reporting faults, all
 * persisted via /api/reports. Report transitions walk the machine
 * reported → triaged → in-progress → resolved (reopen by reporter).
 */

async function postReport(body: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  const res = await fetch("/api/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) throw new Error(typeof json?.error === "string" ? json.error : "That didn't land on the board — try again.");
  return json;
}

function useToggle() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function run(body: Record<string, unknown>) {
    setBusy(true);
    setError(false);
    try {
      await postReport(body);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
      router.refresh();
    }
  }
  return { busy, error, run };
}

const pillCls =
  "rounded-full border px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase transition hover:opacity-80 disabled:opacity-60";

export function BackButton({ service, signedIn }: { service: ServiceLine; signedIn: boolean }) {
  const { busy, error, run } = useToggle();
  if (!signedIn) {
    return (
      <Link href="/login?next=/agency" className={`${pillCls}`}
        style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
        aria-label={`Back the ${service.name} repair (sign in)`}>
        Back · {service.backs}
      </Link>
    );
  }
  return (
    <button type="button" disabled={busy} aria-pressed={service.mine}
      aria-label={service.mine ? `Unback the ${service.name} repair` : `Back the ${service.name} repair`}
      onClick={() => void run({ action: "back", serviceId: service.id })}
      className={pillCls}
      style={service.mine
        ? { borderColor: "var(--dir-accent, #cc00ff)", color: "var(--dir-accent, #cc00ff)", background: "transparent" }
        : { borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
      {error ? "Retry" : service.mine ? `Backed ✓ · ${service.backs}` : `Back · ${service.backs}`}
    </button>
  );
}

export function ReportBackButton({ reportId, backs, mine, signedIn }: { reportId: string; backs: number; mine: boolean; signedIn: boolean }) {
  const { busy, error, run } = useToggle();
  if (!signedIn) {
    return (
      <Link href="/login?next=/agency" className={pillCls}
        style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
        aria-label="Back this repair (sign in)">
        Back repair · {backs}
      </Link>
    );
  }
  return (
    <button type="button" disabled={busy} aria-pressed={mine} aria-label={mine ? "Unback this repair" : "Back this repair"}
      onClick={() => void run({ action: "back", reportId })}
      className={pillCls}
      style={mine
        ? { borderColor: "var(--dir-accent, #cc00ff)", color: "var(--dir-accent, #cc00ff)", background: "transparent" }
        : { borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
      {error ? "Retry" : mine ? `Backed ✓ · ${backs}` : `Back repair · ${backs}`}
    </button>
  );
}

const NEXT_LABEL: Record<string, string> = {
  reported: "Triage",
  triaged: "Pick up",
  "in-progress": "Mark resolved",
};

export function TransitionButton({ reportId, status, canReopen }: { reportId: string; status: string; canReopen?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function move(to: string) {
    setBusy(true);
    setError(null);
    try {
      await postReport({ action: "transition", reportId, to });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't move that.");
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  if (status === "resolved") {
    if (!canReopen) return null;
    return (
      <span className="flex items-center gap-2">
        {error && <span className="text-[11px]" style={{ color: "var(--mey-danger)" }}>{error}</span>}
        <button type="button" disabled={busy} onClick={() => void move("reported")}
          className={`${pillCls}`}
          style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}>
          Reopen
        </button>
      </span>
    );
  }
  const next = (Object.keys(NEXT_LABEL) as ReportStatus[]).includes(status as ReportStatus)
    ? ({ reported: "triaged", triaged: "in-progress", "in-progress": "resolved" } as Record<string, string>)[status]
    : null;
  if (!next) return null;
  return (
    <span className="flex items-center gap-2">
      {error && <span className="max-w-[10rem] text-[11px]" style={{ color: "var(--mey-danger)" }}>{error}</span>}
      <button type="button" disabled={busy} onClick={() => void move(next)}
        className={pillCls}
        style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}
        aria-label={`${NEXT_LABEL[status]} — move to ${next}`}>
        {busy ? "…" : NEXT_LABEL[status]}
      </button>
    </span>
  );
}

/** Legacy alias — the landing board's forward-step button. */
export function AdvanceButton({ reportId, status }: { reportId: string; status: string }) {
  return <TransitionButton reportId={reportId} status={status} />;
}

/**
 * ReportForm — "Report a fault": ward + service + detail (+ optional
 * photo to the meyvanguard-report-photos bucket). Lands as reported.
 */
export function ReportForm({
  services,
  signedIn,
  wards,
  defaultWardSlug,
}: {
  services: ServiceLine[];
  signedIn: boolean;
  wards?: WardLine[];
  defaultWardSlug?: string;
}) {
  const router = useRouter();
  const initialWard = wards?.find((w) => w.slug === defaultWardSlug) ?? wards?.[0];
  const [wardSlug, setWardSlug] = useState(initialWard?.slug ?? services[0]?.wardSlug ?? "bellville");
  const [serviceId, setServiceId] = useState(() => services.find((s) => s.wardSlug === (initialWard?.slug ?? "bellville"))?.id ?? services[0]?.id ?? "");
  const [detail, setDetail] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const wardServices = services.filter((s) => !s.wardSlug || s.wardSlug === wardSlug);
  const ward = wards?.find((w) => w.slug === wardSlug);

  function pickWard(slug: string) {
    setWardSlug(slug);
    const first = services.find((s) => s.wardSlug === slug);
    setServiceId(first?.id ?? "");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (detail.trim().length < 3) {
      setError("Tell the board what is broken.");
      return;
    }
    setBusy(true);
    setError(null);
    setSent(false);
    try {
      let photoPath: string | undefined;
      if (photo) {
        const sb = getBrowserClient();
        const { data: userData } = await sb.auth.getUser();
        const uid = userData.user?.id;
        if (!uid) throw new Error("Sign in to attach a photo.");
        const ext = photo.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        photoPath = `${uid}/reports/${Date.now()}.${ext}`;
        const { error: uploadError } = await sb.storage.from("meyvanguard-report-photos")
          .upload(photoPath, photo, { contentType: photo.type, upsert: true });
        if (uploadError) throw new Error(`Photo upload failed: ${uploadError.message}`);
      }
      await postReport({ action: "create", serviceId: serviceId || undefined, wardId: ward?.id, detail: detail.trim(), ...(photoPath ? { photoPath } : {}) });
      setSent(true);
      setDetail("");
      setPhoto(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't land on the board — try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <MeyCard className="mx-auto w-full max-w-4xl p-6 text-left" data-report-form>
      <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
        Report a fault
      </p>
      <p className="mt-2 max-w-xl text-sm" style={{ color: "var(--mey-text-muted)" }}>
        It lands on the service board as reported — triage it, pick it up, watch it resolve.
      </p>
      {sent && (
        <p className="mt-3 text-sm font-medium" style={{ color: "var(--mey-accent2)" }} role="status">
          On the board. Reported — waiting for hands.
        </p>
      )}
      <form onSubmit={onSubmit} className="mt-4 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2 sm:max-w-lg">
          {wards && wards.length > 0 && (
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="report-ward">Ward</MeyLabel>
              <MeySelect id="report-ward" value={wardSlug} onChange={(e) => pickWard(e.target.value)}>
                {wards.map((w) => <option key={w.id} value={w.slug}>{w.name}</option>)}
              </MeySelect>
            </div>
          )}
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="report-service">Service</MeyLabel>
            <MeySelect id="report-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
              {wardServices.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
              {wardServices.length === 0 && <option value="">General</option>}
            </MeySelect>
          </div>
        </div>
        <div className="grid gap-1.5">
          <MeyLabel htmlFor="report-detail">What&apos;s broken</MeyLabel>
          <MeyTextarea id="report-detail" value={detail} onChange={(e) => setDetail(e.target.value)}
            placeholder="Burst pipe at the corner of Weltevreden & Old Oak — water running down the street." rows={3} />
        </div>
        <label className="flex flex-wrap items-center gap-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <input type="file" accept="image/*" aria-label="Fault photo (optional)" className="min-w-0 max-w-full flex-1" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          Photo of the fault (optional)
        </label>
        {error && (
          <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>
        )}
        {signedIn ? (
          <div>
            <MeyButton type="submit" size="lg" disabled={busy}>{busy ? "Posting…" : "Put it on the board"}</MeyButton>
          </div>
        ) : (
          <div>
            <Link href="/login?next=/agency" className="inline-block rounded-full px-6 py-3 text-sm font-semibold text-white"
              style={{ background: "var(--dir-accent, #cc00ff)" }}>
              Sign in to report
            </Link>
          </div>
        )}
      </form>
    </MeyCard>
  );
}
