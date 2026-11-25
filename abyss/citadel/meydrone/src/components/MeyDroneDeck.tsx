"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MeyShell } from "@meymatrix/ui/shell";
import { MeyHeroWordmark } from "@meymatrix/ui";
import { MeyBackground } from "@meymatrix/ui/background";
import { MeyButton } from "@meymatrix/ui/button";
import { MeyCard } from "@meymatrix/ui/card";
import { MeyTag } from "@meymatrix/ui/tag";
import { MeySwitch } from "@meymatrix/ui/switch";
import { MeyDivider } from "@meymatrix/ui/divider";
import { useDrone } from "@/lib/useDrone";
import type { DroneAction } from "@/lib/protocol";
import { MeyDroneStick } from "./MeyDroneStick";

const KEY_AXES: Record<string, { axis: "roll" | "pitch" | "throttle" | "yaw"; value: number }> = {
  w: { axis: "pitch", value: 0.72 },
  s: { axis: "pitch", value: -0.72 },
  d: { axis: "roll", value: 0.72 },
  a: { axis: "roll", value: -0.72 },
  ArrowUp: { axis: "throttle", value: 0.72 },
  ArrowDown: { axis: "throttle", value: -0.72 },
  ArrowRight: { axis: "yaw", value: 0.72 },
  ArrowLeft: { axis: "yaw", value: -0.72 },
};

const KEY_ACTIONS: Record<string, DroneAction> = {
  c: "calibrate",
  f: "flip",
};

/** How long a command's flags stay queued, plus a little settle time. */
const ACTION_BUSY_MS: Record<DroneAction, number> = {
  // May include a 2 s gyro re-arm before the 1 s take-off pulse.
  onekey: 3400,
  stop: 1400,
  calibrate: 2400,
  flip: 900,
};

function age(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return "—";
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

export function MeyDroneDeck() {
  const { sticks, status, setSticks, command, setHeadless, centre } = useDrone();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const runAction = useCallback(
    async (action: DroneAction) => {
      if (busyRef.current) return;
      if (action === "flip" && !window.confirm("Flip the drone? It needs clear space around it.")) {
        return;
      }
      busyRef.current = true;
      setBusy(true);
      try {
        // Flags are pulsed for a fixed window (take-off 1 s, gyro 2 s), and a
        // take-off after a motor cut spends 2 s re-arming first. Keep the
        // button dead for the whole window so a double click cannot undo it.
        await command(action);
        await new Promise((resolve) => setTimeout(resolve, ACTION_BUSY_MS[action]));
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [command],
  );

  useEffect(() => {
    const held = new Set<string>();
    let lastKeyboard = "";

    const writeFromKeys = () => {
      const next = { roll: 0, pitch: 0, throttle: 0, yaw: 0 };
      for (const key of held) {
        const axis = KEY_AXES[key];
        if (!axis) continue;
        next[axis.axis] = axis.value;
      }
      const signature = JSON.stringify(next);
      if (signature === lastKeyboard) return;
      lastKeyboard = signature;
      setSticks(next);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      if (key in KEY_AXES) {
        event.preventDefault();
        held.add(key);
        writeFromKeys();
        return;
      }
      if (key === " ") {
        event.preventDefault();
        void runAction("onekey");
        return;
      }
      if (key === "Shift") {
        // Ignore Shift pressed while a stick key is held, so modifying a
        // movement chord never cuts the motors mid-flight.
        if (held.size > 0) return;
        event.preventDefault();
        void runAction("stop");
        return;
      }
      if (key in KEY_ACTIONS) {
        event.preventDefault();
        void runAction(KEY_ACTIONS[key]);
        return;
      }
      if (key === "h") {
        event.preventDefault();
        void setHeadless(!(status?.headless ?? false));
        return;
      }
      if (key === "Escape") {
        held.clear();
        lastKeyboard = "";
        centre();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key in KEY_AXES) {
        event.preventDefault();
        held.delete(key);
        writeFromKeys();
      }
    };

    const onBlur = () => {
      held.clear();
      lastKeyboard = "";
      centre();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [centre, runAction, setHeadless, setSticks, status?.headless]);

  const linkUp = status?.linkUp ?? false;
  const bound = status?.bound ?? false;
  const headless = status?.headless ?? false;

  return (
    <MeyShell
      element="sun"
      main={false}
      
      background={<MeyBackground element="sun" />}
      nav={() => (
        <header className="mx-auto flex max-w-[1120px] flex-wrap items-end justify-between gap-4 px-5 pt-8 pb-4">
          <MeyHeroWordmark
            element="sun"
            tag="MeyDrone"
            caption="Wake up! · flight deck"
            style={{ fontSize: "2.1rem" }}
          />

          <div className="flex flex-wrap gap-2">
            <MeyTag element="sun" variant={linkUp ? "default" : "outline"}>
              {linkUp ? "link up" : bound ? "waiting for drone" : "relay offline"}
            </MeyTag>
            <MeyTag element="sun" variant="secondary">
              {status ? `${status.relay.host}:${status.relay.port}` : "192.168.2.114:7098"}
            </MeyTag>
            <MeyTag element="sun" variant="outline">
              telemetry {age(status?.telemetryAgeMs)}
            </MeyTag>
          </div>
        </header>
      )}
    >
      <div className="mx-auto max-w-[1120px] px-5 pb-14">
        <MeyDivider element="sun" />

        <div className="mt-5 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start gap-5 max-[900px]:grid-cols-[minmax(0,1fr)]">
          <MeyCard element="sun" className="grid gap-4">
            <div>
              <h2 className="m-0 font-[var(--font-heading,inherit)] text-[1.05rem] tracking-[0.14em] uppercase">Flight</h2>
              <p className="mt-[0.35rem] mb-0 text-[0.82rem] leading-[1.45] text-muted-foreground">Spring-return sticks. Release to level. Failsafe centres after 400 ms.</p>
            </div>

            <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] justify-items-center gap-6">
              <MeyDroneStick
                label="Left"
                caption="throttle · yaw"
                xLabel="yaw"
                yLabel="throttle"
                value={{ x: sticks.yaw, y: sticks.throttle }}
                onChange={(x, y) => setSticks({ yaw: x, throttle: y })}
                disabled={!bound}
              />
              <MeyDroneStick
                label="Right"
                caption="pitch · roll"
                xLabel="roll"
                yLabel="pitch"
                value={{ x: sticks.roll, y: sticks.pitch }}
                onChange={(x, y) => setSticks({ roll: x, pitch: y })}
                disabled={!bound}
              />
            </div>

            <div className="grid gap-[0.4rem] border-t border-[color-mix(in_srgb,var(--color-foreground)_18%,transparent)] pt-3">
              {(
                [
                  ["roll", sticks.roll],
                  ["pitch", sticks.pitch],
                  ["throttle", sticks.throttle],
                  ["yaw", sticks.yaw],
                ] as const
              ).map(([name, value]) => (
                <div key={name} className="grid grid-cols-[5.5rem_minmax(0,1fr)_3rem] items-center gap-[0.6rem] text-[0.72rem] tracking-[0.08em] text-muted-foreground uppercase">
                  <span>{name}</span>
                  <span className="relative h-[6px] rounded-full bg-[color-mix(in_srgb,var(--color-foreground)_12%,transparent)]">
                    <span
                      className="absolute top-0 bottom-0 rounded-full bg-primary transition-[width] duration-40"
                      style={{ width: `${Math.abs(value) * 50}%`, left: value < 0 ? undefined : "50%", right: value < 0 ? "50%" : undefined }}
                    />
                  </span>
                  <span className="text-right text-foreground tabular-nums">
                    {value > 0 ? "+" : ""}
                    {Math.round(value * 100)}
                  </span>
                </div>
              ))}
            </div>
          </MeyCard>

          <div className="grid gap-5">
            <MeyCard element="sun" className="grid gap-4">
              <div>
                <h2 className="m-0 font-[var(--font-heading,inherit)] text-[1.05rem] tracking-[0.14em] uppercase">Command</h2>
                <p className="mt-[0.35rem] mb-0 text-[0.82rem] leading-[1.45] text-muted-foreground">
                  One-key is a toggle: the same bit takes off and lands. After a
                  motor cut the next take-off calibrates the gyro for 2 s first —
                  set the drone down flat and still.
                </p>
              </div>

              <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-[0.6rem] [&>:first-child]:col-span-2 [&>:nth-child(2)]:col-span-2">
                <MeyButton
                  element="sun"
                  size="lg"
                  disabled={!linkUp || busy}
                  onClick={() => void runAction("onekey")}
                >
                  Take off / Land
                </MeyButton>
                <MeyButton
                  element="sun"
                  size="lg"
                  variant="destructive"
                  disabled={!bound || busy}
                  onClick={() => void runAction("stop")}
                >
                  Kill motors
                </MeyButton>
                <MeyButton
                  element="sun"
                  variant="outline"
                  disabled={!linkUp || busy}
                  onClick={() => void runAction("calibrate")}
                >
                  Calibrate gyro
                </MeyButton>
                <MeyButton
                  element="sun"
                  variant="outline"
                  disabled={!linkUp || busy}
                  onClick={() => void runAction("flip")}
                >
                  Flip
                </MeyButton>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-[0.6rem] border-t border-[color-mix(in_srgb,var(--color-foreground)_18%,transparent)] pt-3">
                <MeySwitch
                  element="sun"
                  checked={headless}
                  onCheckedChange={(checked) => void setHeadless(checked)}
                  label="Headless mode"
                />
                <MeyButton element="sun" variant="ghost" onClick={centre}>
                  Centre sticks
                </MeyButton>
              </div>
            </MeyCard>

            <MeyCard element="sun" className="grid gap-4">
              <div>
                <h2 className="m-0 font-[var(--font-heading,inherit)] text-[1.05rem] tracking-[0.14em] uppercase">Telemetry</h2>
                <p className="mt-[0.35rem] mb-0 text-[0.82rem] leading-[1.45] text-muted-foreground">Raw UDP reply from 192.168.1.1:7099.</p>
              </div>
              <pre className="m-0 min-h-[3.6rem] rounded-lg border-2 border-foreground bg-[color-mix(in_srgb,var(--color-foreground)_5%,var(--color-card))] p-[0.85rem] font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.78rem] leading-[1.5] break-words whitespace-pre-wrap">
                {status?.telemetry
                  ? `${status.telemetry.hex}\n${status.telemetry.ascii}`
                  : "no packets yet"}
              </pre>
              <dl className="m-0 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-4 gap-y-2 text-[0.72rem] tracking-[0.08em] uppercase">
                <div className="flex justify-between gap-2 border-b border-dotted border-[color-mix(in_srgb,var(--color-foreground)_25%,transparent)] pb-[0.2rem]">
                  <dt className="text-muted-foreground">id</dt>
                  <dd className="m-0 max-w-[60%] truncate font-semibold tabular-nums">{status?.telemetry?.id ?? "—"}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-dotted border-[color-mix(in_srgb,var(--color-foreground)_25%,transparent)] pb-[0.2rem]">
                  <dt className="text-muted-foreground">sent</dt>
                  <dd className="m-0 max-w-[60%] truncate font-semibold tabular-nums">{status?.packetsSent ?? 0}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-dotted border-[color-mix(in_srgb,var(--color-foreground)_25%,transparent)] pb-[0.2rem]">
                  <dt className="text-muted-foreground">received</dt>
                  <dd className="m-0 max-w-[60%] truncate font-semibold tabular-nums">{status?.telemetryCount ?? 0}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-dotted border-[color-mix(in_srgb,var(--color-foreground)_25%,transparent)] pb-[0.2rem]">
                  <dt className="text-muted-foreground">last</dt>
                  <dd className="m-0 max-w-[60%] truncate font-semibold tabular-nums">{status?.lastAction ?? "—"}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-dotted border-[color-mix(in_srgb,var(--color-foreground)_25%,transparent)] pb-[0.2rem]">
                  <dt className="text-muted-foreground">alt hold</dt>
                  <dd className="m-0 max-w-[60%] truncate font-semibold tabular-nums">on</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-dotted border-[color-mix(in_srgb,var(--color-foreground)_25%,transparent)] pb-[0.2rem]">
                  <dt className="text-muted-foreground">error</dt>
                  <dd className="m-0 max-w-[60%] truncate font-semibold tabular-nums">{status?.error ?? "none"}</dd>
                </div>
              </dl>
            </MeyCard>

            <MeyCard element="sun" className="grid gap-4">
              <div>
                <h2 className="m-0 font-[var(--font-heading,inherit)] text-[1.05rem] tracking-[0.14em] uppercase">Keys</h2>
                <p className="mt-[0.35rem] mb-0 text-[0.82rem] leading-[1.45] text-muted-foreground">Hold to deflect. Arrows are throttle and yaw.</p>
              </div>
              <ul className="m-0 grid list-none gap-[0.45rem] p-0 text-[0.78rem] text-muted-foreground">
                <li className="flex flex-wrap items-center gap-[0.35rem]"><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">W</kbd><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">S</kbd> pitch</li>
                <li className="flex flex-wrap items-center gap-[0.35rem]"><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">A</kbd><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">D</kbd> roll</li>
                <li className="flex flex-wrap items-center gap-[0.35rem]"><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">↑</kbd><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">↓</kbd> throttle</li>
                <li className="flex flex-wrap items-center gap-[0.35rem]"><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">←</kbd><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">→</kbd> yaw</li>
                <li className="flex flex-wrap items-center gap-[0.35rem]"><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">Space</kbd> take off / land</li>
                <li className="flex flex-wrap items-center gap-[0.35rem]"><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">Shift</kbd> kill motors</li>
                <li className="flex flex-wrap items-center gap-[0.35rem]"><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">C</kbd> calibrate · <kbd>F</kbd> flip · <kbd>H</kbd> headless</li>
                <li className="flex flex-wrap items-center gap-[0.35rem]"><kbd className="inline-block min-w-[1.6rem] rounded border-[1.5px] border-foreground bg-card px-[0.35rem] py-[0.1rem] text-center font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.72rem] text-foreground shadow-[1.5px_1.5px_0_var(--color-foreground)]">Esc</kbd> centre sticks</li>
              </ul>
            </MeyCard>
          </div>
        </div>

        <p className="mt-6 mb-0 text-[0.72rem] tracking-[0.04em] text-muted-foreground">
          Controller: this PC → relay {status ? `${status.relay.host}:${status.relay.port}` : "192.168.2.114:7098"} →
          drone 192.168.1.1:7099. Indoor testing only.
        </p>
      </div>
    </MeyShell>
  );
}
