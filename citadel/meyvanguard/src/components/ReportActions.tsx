"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import type { ServiceLine } from "@/lib/board-types";

/**
 * Agency board actions — backing repairs and reporting faults, all
 * persisted via /api/reports. Signed-out heroes get the seat path;
 * the board itself keeps reading live rows either way.
 */

async function postReport(body: Record<string, unknown>): Promise<void> {
  const res = await fetch("/api/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) throw new Error(json?.error ?? "That didn't land on the board — try again.");
}

export function BackButton({ service, signedIn }: { service: ServiceLine; signedIn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  if (!signedIn) {
    return (
      <Link
        href="/login?next=/agency"
        className="rounded-full border px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase transition hover:opacity-80"
        style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
        aria-label={`Back the ${service.name} repair (sign in)`}
      >
        Back · {service.backs}
      </Link>
    );
  }
  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={service.mine}
      aria-label={service.mine ? `Unback the ${service.name} repair` : `Back the ${service.name} repair`}
      onClick={async () => {
        setBusy(true);
        setError(false);
        try {
          await postReport({ action: "back", serviceId: service.id });
        } catch {
          setError(true);
        } finally {
          setBusy(false);
          router.refresh();
        }
      }}
      className="rounded-full border px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase transition disabled:opacity-60"
      style={
        service.mine
          ? { borderColor: "var(--dir-accent, #cc00ff)", color: "var(--dir-accent, #cc00ff)", background: "transparent" }
          : { borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }
      }
    >
      {error ? "Retry" : service.mine ? `Backed ✓ · ${service.backs}` : `Back · ${service.backs}`}
    </button>
  );
}

export function AdvanceButton({ reportId, status }: { reportId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = status === "open" ? "Pick up" : "Mark fixed";

  return (
    <span className="flex items-center gap-2">
      {error && (
        <span className="text-[11px]" style={{ color: "var(--mey-danger)" }}>
          {error}
        </span>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await postReport({ action: "advance", reportId });
          } catch (err) {
            setError(err instanceof Error ? err.message : "Couldn't move that.");
          } finally {
            setBusy(false);
            router.refresh();
          }
        }}
        className="rounded-full border px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase transition hover:opacity-80 disabled:opacity-60"
        style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}
      >
        {label}
      </button>
    </span>
  );
}

/**
 * ReportForm — "Report a fault" for the Agency seat: pick a service,
 * say what's broken, it lands on the board as an open report.
 */
export function ReportForm({ services, signedIn }: { services: ServiceLine[]; signedIn: boolean }) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (detail.trim().length < 3) {
      setError("Tell the board what is broken.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await postReport({ action: "create", serviceId, detail: detail.trim() });
      setSent(true);
      setDetail("");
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
        It lands on the service board as an open line — pick it up, back it, watch it close.
      </p>
      {sent && (
        <p className="mt-3 text-sm font-medium" style={{ color: "var(--mey-accent2)" }} role="status">
          On the board. Open — waiting for hands.
        </p>
      )}
      <form onSubmit={onSubmit} className="mt-4 grid gap-4">
        <div className="grid gap-1.5 sm:max-w-xs">
          <MeyLabel htmlFor="report-service">Service</MeyLabel>
          <MeySelect id="report-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </MeySelect>
        </div>
        <div className="grid gap-1.5">
          <MeyLabel htmlFor="report-detail">What&apos;s broken</MeyLabel>
          <MeyTextarea
            id="report-detail"
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="Burst pipe at the corner of Weltevreden & Old Oak — water running down the street."
            rows={3}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>
            {error}
          </p>
        )}
        {signedIn ? (
          <div>
            <MeyButton type="submit" size="lg" disabled={busy}>
              {busy ? "Posting…" : "Put it on the board"}
            </MeyButton>
          </div>
        ) : (
          <div>
            <Link
              href="/login?next=/agency"
              className="inline-block rounded-full px-6 py-3 text-sm font-semibold text-white"
              style={{ background: "var(--dir-accent, #cc00ff)" }}
            >
              Sign in to report
            </Link>
          </div>
        )}
      </form>
    </MeyCard>
  );
}
