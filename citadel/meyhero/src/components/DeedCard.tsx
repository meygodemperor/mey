"use client";

/**
 * DeedCard — one deed on the glass plate: proof photo (or night plate),
 * author line, tags, proposed points, and the attest meter. Verified
 * deeds wear the pack's orbiting gold beam; attesting is an offline-first
 * outbox op (enqueue → flush → /api/deeds attest, quorum mints server-side).
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyTag } from "@meymatrix/ui";
import { enqueueAttest, newOpId, sendAttest, type AttestOp } from "@/lib/offline";
import { timeAgo } from "@/lib/rank";
import type { DeedView } from "@/lib/types";
import { BadgeCheckIcon } from "./icons";

function DeedPhoto({ deed }: { deed: DeedView }) {
  const [failed, setFailed] = useState(false);
  if (!deed.photo || failed) {
    return (
      <div
        className="relative mb-3 flex h-36 items-end overflow-hidden rounded-xl"
        style={{
          background:
            "radial-gradient(70% 90% at 30% 10%, rgba(0,102,255,.35), transparent), linear-gradient(180deg, #0a1830, #020617)",
          border: "1px solid var(--mey-line)",
        }}
        aria-hidden="true"
      >
        <span className="px-3 pb-2 font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--mey-info)" }}>
          {deed.place || "Night shift"}
        </span>
      </div>
    );
  }
  return (
    <figure className="relative mb-3 overflow-hidden rounded-xl" style={{ border: "1px solid var(--mey-line)" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={deed.photo.url}
        alt={deed.title}
        className="h-44 w-full object-cover"
        loading="lazy"
        onError={() => setFailed(true)}
      />
      <figcaption className="absolute inset-x-0 bottom-0 bg-black/55 px-2 py-1 text-[10px]" style={{ color: "#e8eef9" }}>
        {deed.photo.credit}
      </figcaption>
    </figure>
  );
}

export function DeedCard({
  deed,
  signedIn,
  myHeroId = null,
}: {
  deed: DeedView;
  signedIn: boolean;
  myHeroId?: string | null;
}) {
  const isMine = Boolean(myHeroId && deed.author_id === myHeroId);
  const router = useRouter();
  const [attests, setAttests] = useState(deed.attests);
  const [done, setDone] = useState(deed.iAttested);
  const [note, setNote] = useState<string | null>(null);
  const pct = Math.min(100, Math.round((attests / deed.quorum) * 100));

  const attest = async () => {
    if (done) return;
    const op: AttestOp = { id: newOpId(), updated_at: new Date().toISOString(), deed_id: deed.id };
    setAttests((n) => n + 1);
    setDone(true);
    await enqueueAttest(op);
    const ok = await sendAttest(op);
    if (!ok) {
      setNote("Queued — attestation lands when you're back online.");
      return;
    }
    setNote("Attested. Neighbours verify neighbours here.");
    router.refresh();
  };

  return (
    <MeyCard className={deed.status === "verified" ? "water-beam min-w-0 p-5 text-left" : "min-w-0 p-5 text-left"}>
      <DeedPhoto deed={deed} />
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-medium" style={{ color: "var(--mey-text)" }}>
          {deed.author?.display_name ?? "A hero"}{" "}
          <span style={{ color: "var(--mey-text-muted)" }}>
            {deed.author?.handle ?? ""} · {timeAgo(deed.created_at)}
          </span>
        </span>
        {deed.status === "verified" && (
          <span className="flex items-center gap-1" style={{ color: "var(--mey-warning)" }}>
            <BadgeCheckIcon /> Verified
          </span>
        )}
      </div>
      <h3 className="mb-2 font-medium" style={{ color: "var(--mey-text)" }}>
        {deed.title}
      </h3>
      {deed.body && (
        <p className="mb-3 line-clamp-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          {deed.body}
        </p>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {deed.tags.map((t) => (
          <MeyTag key={t} variant="secondary" className="font-mono text-[11px]" style={{ textTransform: "none" }}>
            #{t}
          </MeyTag>
        ))}
        <span className="font-mono text-[11px]" style={{ color: "var(--mey-warning)" }}>
          +{deed.hp_proposed} HP · {deed.place}
        </span>
      </div>
      <div
        className="mb-3 h-1 overflow-hidden rounded-full"
        style={{ background: "color-mix(in srgb, var(--mey-surface-muted) 80%, transparent)" }}
        role="progressbar"
        aria-valuenow={attests}
        aria-valuemin={0}
        aria-valuemax={deed.quorum}
        aria-label={`${attests} of ${deed.quorum} attests`}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: deed.status === "verified" ? "var(--mey-warning)" : "var(--mey-accent)",
          }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 text-xs" style={{ color: "var(--mey-text-muted)" }}>
          {deed.status === "verified"
            ? `${attests} attests · office held`
            : `${attests}/${deed.quorum} attests to verify`}
        </span>
        {deed.status === "verified" ? (
          <MeyButton size="sm" variant="secondary" disabled>
            Sealed ✓
          </MeyButton>
        ) : isMine ? (
          <MeyButton size="sm" variant="outline" disabled aria-label="Your deed — neighbours attest">
            Your deed
          </MeyButton>
        ) : !signedIn ? (
          <MeyButton size="sm" href="/login?next=%2Ffeed">
            Sign in to attest
          </MeyButton>
        ) : (
          <MeyButton size="sm" variant={done ? "secondary" : "default"} disabled={done} onClick={() => void attest()}>
            {done ? "Attested ✓" : "Attest"}
          </MeyButton>
        )}
      </div>
      {note && (
        <p className="mt-2 text-xs" style={{ color: "var(--mey-text-muted)" }} role="status">
          {note}
        </p>
      )}
    </MeyCard>
  );
}
