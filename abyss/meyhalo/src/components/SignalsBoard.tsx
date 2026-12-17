"use client";

import { useState, type FormEvent } from "react";
import { MeyButton, MeyCard, MeyEye, MeyInput, MeyLabel, MeySelect, MeyTag, MeyTextarea } from "@meymatrix/ui";
import { SIGNAL_WINDOWS, STATIONS, type SignalWindow } from "@/lib/content";

interface Signup {
  name: string;
  windowId: string;
  hands: string;
  ref: string;
}

function spotsLeft(w: SignalWindow, extra: number) {
  return Math.max(0, w.crewNeeded - (w.crewSigned + extra));
}

/**
 * SignalsBoard — the Air page's living half: the week's signal windows
 * with live spots, and the sign-up form that takes a hand onto the
 * muster with a confirmation slip. Front-end only: the roster lives in
 * component state for the visit.
 */
export default function SignalsBoard() {
  const [signed, setSigned] = useState<Signup | null>(null);
  const [extraByWindow, setExtraByWindow] = useState<Record<string, number>>({});

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const windowId = String(data.get("window") ?? "");
    const hands = String(data.get("hands") ?? "1");
    const window = SIGNAL_WINDOWS.find((w) => w.id === windowId);
    if (!name || !window) return;
    const ref = `MH-${Math.floor(1000 + Math.random() * 9000)}`;
    setSigned({ name, windowId, hands, ref });
    setExtraByWindow((prev) => ({ ...prev, [windowId]: (prev[windowId] ?? 0) + Number(hands) }));
  }

  function reset() {
    setSigned(null);
  }

  const signedWindow = signed ? SIGNAL_WINDOWS.find((w) => w.id === signed.windowId) : undefined;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr]">
      <section aria-label="This week's signal windows" className="grid gap-3">
        <h2 className="font-heading text-2xl font-semibold tracking-tight uppercase">This week&apos;s windows</h2>
        {SIGNAL_WINDOWS.map((w) => {
          const left = spotsLeft(w, extraByWindow[w.id] ?? 0);
          const mine = signed?.windowId === w.id;
          return (
            <div
              key={w.id}
              className="rounded-xl border p-4"
              style={{
                borderColor: mine ? "var(--mey-accent)" : "var(--mey-line)",
                background: "var(--mey-surface)",
                boxShadow: mine ? `0 0 0 1px var(--mey-accent), 0 0 18px color-mix(in srgb, var(--mey-accent) 30%, transparent)` : undefined,
              }}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-heading text-lg font-semibold">{w.name}</span>
                <span className="font-mono text-xs font-bold tracking-[0.1em] uppercase" style={{ color: "var(--mey-accent)" }}>{w.time}</span>
                {mine ? <MeyTag>You&apos;re signed up</MeyTag> : left === 0 ? <MeyTag variant="secondary">Full muster</MeyTag> : <MeyTag>{left} spot{left === 1 ? "" : "s"} left</MeyTag>}
              </div>
              <p className="mt-1 text-sm font-semibold">{w.station}</p>
              <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{w.note}</p>
              <p className="mt-2 text-xs" style={{ color: "var(--mey-text-muted)" }}>Keeper: {w.keeper}</p>
            </div>
          );
        })}
      </section>

      <section aria-label="Sign up for a window" className="lg:sticky lg:top-40">
        {signed && signedWindow ? (
          <MeyCard>
            <div className="grid justify-items-center gap-3 text-center">
              <MeyEye element="halo" size={44} crop label="Signal confirmed" />
              <p className="font-mono text-xs font-bold tracking-[0.2em] uppercase" style={{ color: "var(--mey-accent)" }}>
                On the muster · {signed.ref}
              </p>
              <h3 className="font-heading text-2xl font-semibold">You&apos;re on the list, {signed.name.split(" ")[0]}.</h3>
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {signed.hands} hand{signed.hands === "1" ? "" : "s"} signed to <strong style={{ color: "var(--mey-text)" }}>{signedWindow.name}</strong> at{" "}
                <strong style={{ color: "var(--mey-text)" }}>{signedWindow.station}</strong>, {signedWindow.time}. {signedWindow.keeper} is your keeper for
                the window — arrive fifteen minutes early and bring steady hands.
              </p>
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                This is a front-end rehearsal roster, so the slip lives only on this page. In the real watch, Wren Thane would
                have written you into the night book already.
              </p>
              <MeyButton variant="secondary" onClick={reset}>Sign up another hand</MeyButton>
            </div>
          </MeyCard>
        ) : (
          <MeyCard>
            <h2 className="font-heading text-2xl font-semibold tracking-tight uppercase">Sign the watch book</h2>
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Pick a window and put your name down. Keepers confirm by lantern light and grumbling, in that order.
            </p>
            <form onSubmit={onSubmit} className="mt-5 grid gap-4">
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="sig-name">Your name</MeyLabel>
                <MeyInput id="sig-name" name="name" required placeholder="e.g. Jules Hart" autoComplete="name" />
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="sig-station">Nearest station</MeyLabel>
                <MeySelect id="sig-station" name="station" defaultValue="">
                  <option value="" disabled>Choose a station…</option>
                  {STATIONS.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="sig-window">Signal window</MeyLabel>
                <MeySelect id="sig-window" name="window" required defaultValue="">
                  <option value="" disabled>Choose a window…</option>
                  {SIGNAL_WINDOWS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} — {w.station} · {w.time}
                    </option>
                  ))}
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="sig-hands">Hands coming (you + crew)</MeyLabel>
                <MeySelect id="sig-hands" name="hands" defaultValue="1">
                  <option value="1">Just me — 1 hand</option>
                  <option value="2">Me + one — 2 hands</option>
                  <option value="3">A full pair plus — 3 hands</option>
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="sig-note">Note for the keeper (optional)</MeyLabel>
                <MeyTextarea id="sig-note" name="note" rows={3} placeholder="Can trim a wick. Cannot be trusted near the fog horn. Etc." />
              </div>
              <MeyButton type="submit" size="lg">Sign the watch book</MeyButton>
              <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                Front-end only — nothing leaves this page, and the roster resets when you reload.
              </p>
            </form>
          </MeyCard>
        )}
      </section>
    </div>
  );
}
