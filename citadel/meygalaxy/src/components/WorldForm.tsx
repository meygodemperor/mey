"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";

/** Add a user-entered world dossier. Labelled user data — never catalogue. */
export default function WorldForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const payload: Record<string, string> = {};
    for (const [k, v] of fd.entries()) payload[k] = String(v);
    try {
      const res = await fetch("/api/worlds", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? `failed (${res.status})`);
      }
      setOpen(false);
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <MeyButton variant="outline" onClick={() => setOpen(true)}>
        Add a world dossier
      </MeyButton>
    );
  }

  const field = "grid gap-1.5";
  return (
    <MeyCard>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <p className="m-0 text-sm sm:col-span-2" style={{ color: "var(--mey-text-muted)" }}>
          User-entered dossier — labelled as yours, never as catalogue data. Leave measurements blank
          when unknown; blank stays blank.
        </p>
        <div className={field}>
          <MeyLabel htmlFor="w-name">Name *</MeyLabel>
          <MeyInput id="w-name" name="name" required placeholder="e.g. 216 Kleopatra" />
        </div>
        <div className={field}>
          <MeyLabel htmlFor="w-designation">Designation</MeyLabel>
          <MeyInput id="w-designation" name="designation" placeholder="216" />
        </div>
        <div className={field}>
          <MeyLabel htmlFor="w-class">Class</MeyLabel>
          <MeyInput id="w-class" name="class" placeholder="Main-belt Asteroid" />
        </div>
        <div className={field}>
          <MeyLabel htmlFor="w-diameter">Diameter (km)</MeyLabel>
          <MeyInput id="w-diameter" name="diameter_km" type="number" step="any" min="0" />
        </div>
        <div className={field}>
          <MeyLabel htmlFor="w-density">Density (g/cm³)</MeyLabel>
          <MeyInput id="w-density" name="density_g_cm3" type="number" step="any" min="0" />
        </div>
        <div className={field}>
          <MeyLabel htmlFor="w-orbit">Orbit period (days)</MeyLabel>
          <MeyInput id="w-orbit" name="orbit_period_d" type="number" step="any" min="0" />
        </div>
        <div className={field}>
          <MeyLabel htmlFor="w-semi">Semi-major axis (au)</MeyLabel>
          <MeyInput id="w-semi" name="semimajor_au" type="number" step="any" min="0" />
        </div>
        <div className={`${field} sm:col-span-2`}>
          <MeyLabel htmlFor="w-notes">Notes (where did these numbers come from?)</MeyLabel>
          <MeyTextarea id="w-notes" name="notes" rows={3} placeholder="Source note for your own record…" />
        </div>
        {error ? (
          <p role="alert" className="m-0 text-sm sm:col-span-2">
            {error}
          </p>
        ) : null}
        <div className="flex gap-3 sm:col-span-2">
          <MeyButton type="submit" disabled={busy}>
            {busy ? "Adding…" : "Add dossier"}
          </MeyButton>
          <MeyButton type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </MeyButton>
        </div>
      </form>
    </MeyCard>
  );
}
