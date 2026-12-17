"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import { RESEARCH_TAGS } from "@/lib/board-types";
import { submitResearch } from "@/lib/offline";

/** Append a research-log entry (queues offline when the network is gone). */
export default function ResearchForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const fd = new FormData(e.currentTarget);
    try {
      const outcome = await submitResearch(
        String(fd.get("title") ?? ""),
        String(fd.get("body") ?? ""),
        String(fd.get("tag") ?? "note"),
      );
      e.currentTarget.reset();
      if (outcome === "queued") setNotice("Offline — entry queued in the outbox and will sync on reconnect.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const field = "grid gap-1.5";
  return (
    <MeyCard>
      <h2 className="m-0 text-lg font-bold">Add a research entry</h2>
      <form onSubmit={onSubmit} className="mt-4 grid gap-3 sm:grid-cols-[1fr_12rem]">
        <div className={field}>
          <MeyLabel htmlFor="r-title">Title *</MeyLabel>
          <MeyInput id="r-title" name="title" required placeholder="e.g. Fabricator throughput check" />
        </div>
        <div className={field}>
          <MeyLabel htmlFor="r-tag">Tag</MeyLabel>
          <MeySelect id="r-tag" name="tag" defaultValue="note">
            {RESEARCH_TAGS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </MeySelect>
        </div>
        <div className={`${field} sm:col-span-2`}>
          <MeyLabel htmlFor="r-body">Body</MeyLabel>
          <MeyTextarea id="r-body" name="body" rows={4} placeholder="Finding, derivation, question…" />
        </div>
        <div className="sm:col-span-2">
          <MeyButton type="submit" disabled={busy}>
            {busy ? "Writing…" : "Write entry"}
          </MeyButton>
        </div>
      </form>
      {notice ? <p className="mt-2 text-sm">{notice}</p> : null}
      {error ? (
        <p role="alert" className="mt-2 text-sm">
          {error}
        </p>
      ) : null}
    </MeyCard>
  );
}
