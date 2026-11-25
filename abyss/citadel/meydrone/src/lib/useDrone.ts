"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DroneStatus } from "@/lib/drone-link";
import {
  NEUTRAL_SETPOINT,
  type DroneAction,
  type StickSetpoint,
} from "@/lib/protocol";

const SETPOINT_INTERVAL_MS = 50;
const SETPOINT_KEEPALIVE_MS = 250;
const STATUS_INTERVAL_MS = 400;

export interface DroneController {
  sticks: StickSetpoint;
  status: DroneStatus | null;
  setSticks: (patch: Partial<StickSetpoint>) => void;
  command: (action: DroneAction) => Promise<void>;
  setHeadless: (enabled: boolean) => Promise<void>;
  centre: () => void;
}

export function useDrone(): DroneController {
  const [sticks, setSticksState] = useState<StickSetpoint>({ ...NEUTRAL_SETPOINT });
  const [status, setStatus] = useState<DroneStatus | null>(null);

  const sticksRef = useRef<StickSetpoint>({ ...NEUTRAL_SETPOINT });
  const lastSentRef = useRef(0);
  const lastPayloadRef = useRef("");

  const setSticks = useCallback((patch: Partial<StickSetpoint>) => {
    const next = { ...sticksRef.current, ...patch };
    for (const key of Object.keys(next) as (keyof StickSetpoint)[]) {
      const value = next[key];
      next[key] = Math.max(-1, Math.min(1, Number.isFinite(value) ? value : 0));
    }
    sticksRef.current = next;
    setSticksState(next);
  }, []);

  const centre = useCallback(() => {
    setSticks({ ...NEUTRAL_SETPOINT });
  }, [setSticks]);

  // 20 Hz setpoint pump. Sends on change, and at least every 250 ms so the
  // server's 400 ms failsafe never trips while the deck is open.
  useEffect(() => {
    let alive = true;

    const pump = async () => {
      if (!alive) return;
      const payload = JSON.stringify(sticksRef.current);
      const now = Date.now();
      if (payload === lastPayloadRef.current && now - lastSentRef.current < SETPOINT_KEEPALIVE_MS) {
        return;
      }
      lastPayloadRef.current = payload;
      lastSentRef.current = now;
      try {
        const response = await fetch("/api/drone/setpoint", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: payload,
          cache: "no-store",
        });
        if (response.ok) setStatus((await response.json()) as DroneStatus);
      } catch {
        // The status poll will surface a dead server.
      }
    };

    const timer = window.setInterval(pump, SETPOINT_INTERVAL_MS);
    void pump();
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let alive = true;

    const poll = async () => {
      try {
        const response = await fetch("/api/drone/status", { cache: "no-store" });
        if (!response.ok) return;
        const next = (await response.json()) as DroneStatus;
        if (alive) setStatus(next);
      } catch {
        // keep the last status; the HUD shows the age
      }
    };

    const timer = window.setInterval(poll, STATUS_INTERVAL_MS);
    void poll();
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  // Never leave the deck with a held stick.
  useEffect(() => {
    const release = () => {
      sticksRef.current = { ...NEUTRAL_SETPOINT };
      lastPayloadRef.current = JSON.stringify(NEUTRAL_SETPOINT);
      lastSentRef.current = 0;
      navigator.sendBeacon?.(
        "/api/drone/setpoint",
        new Blob([JSON.stringify(NEUTRAL_SETPOINT)], { type: "application/json" }),
      );
    };
    window.addEventListener("blur", release);
    window.addEventListener("pagehide", release);
    return () => {
      window.removeEventListener("blur", release);
      window.removeEventListener("pagehide", release);
    };
  }, []);

  const command = useCallback(async (action: DroneAction) => {
    try {
      const response = await fetch("/api/drone/command", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
        cache: "no-store",
      });
      if (response.ok) setStatus((await response.json()) as DroneStatus);
    } catch {
      // status poll surfaces the failure
    }
  }, []);

  const setHeadless = useCallback(async (enabled: boolean) => {
    try {
      const response = await fetch("/api/drone/command", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ headless: enabled }),
        cache: "no-store",
      });
      if (response.ok) setStatus((await response.json()) as DroneStatus);
    } catch {
      // status poll surfaces the failure
    }
  }, []);

  return { sticks, status, setSticks, command, setHeadless, centre };
}
