import { createSocket, type Socket } from "node:dgram";
import {
  DISCONNECT,
  GL_ALT_HOLD,
  GL_CALIBRATE,
  GL_FLIP,
  GL_HEADLESS,
  GL_ONE_KEY,
  GL_STOP,
  HEARTBEAT,
  NEUTRAL_SETPOINT,
  decodeTelemetry,
  encodeControlPacket,
  type DroneAction,
  type StickSetpoint,
  type Telemetry,
} from "./protocol";

const RELAY_HOST = process.env.MEYDRONE_RELAY_HOST ?? "192.168.2.114";
const RELAY_PORT = Number(process.env.MEYDRONE_RELAY_PORT ?? 7098);

const TICK_MS = 40;
const SETPOINT_TIMEOUT_MS = 400;
const HEARTBEAT_MS = 1000;
const LINK_FRESH_MS = 2500;

/** Bump when LinkState changes shape — dev-server hot reload keeps the old
 * singleton in globalThis, and old state would poison the new code. */
const LINK_VERSION = 2;

/** Frames held for a pulse. Spec (RC UFO / CooingDV GL): the drone needs the
 * whole window, not a single frame. */
const ticksFor = (ms: number) => Math.max(1, Math.round(ms / TICK_MS));

const ACTION_FLAGS: Record<DroneAction, { flags1: number; ticks: number }> = {
  // One-key take-off / land — 1000 ms per spec.
  onekey: { flags1: GL_ONE_KEY, ticks: ticksFor(1000) },
  // Emergency stop — 1000 ms.
  stop: { flags1: GL_STOP, ticks: ticksFor(1000) },
  // Gyro calibration — 2000 ms, sticks neutral, drone still and flat.
  calibrate: { flags1: GL_CALIBRATE, ticks: ticksFor(2000) },
  // 360° flip — 600 ms.
  flip: { flags1: GL_FLIP, ticks: ticksFor(600) },
};

type Phase = { action: DroneAction; flags1: number; remaining: number };

interface LinkState {
  version: number;
  socket: Socket | null;
  bound: boolean;
  timer: ReturnType<typeof setInterval> | null;
  sticks: StickSetpoint;
  lastSetpointAt: number;
  headless: boolean;
  /** Command phases still to send, oldest first. */
  pending: Phase[];
  /** A motor cut leaves the flight controller disarmed — calibrate first. */
  rearm: boolean;
  lastAction: DroneAction | null;
  lastActionAt: number;
  packetsSent: number;
  telemetryCount: number;
  lastTelemetry: Telemetry | null;
  lastTelemetryAt: number;
  lastHeartbeatAt: number;
  error: string | null;
  startedAt: number;
}

export interface DroneStatus {
  relay: { host: string; port: number };
  bound: boolean;
  linkUp: boolean;
  telemetryAgeMs: number | null;
  packetsSent: number;
  telemetryCount: number;
  telemetry: Telemetry | null;
  headless: boolean;
  rearm: boolean;
  lastAction: DroneAction | null;
  sticks: StickSetpoint;
  lastSetpointAgeMs: number | null;
  error: string | null;
  uptimeMs: number;
}

const globalForDrone = globalThis as unknown as { __meydroneLink?: LinkState };

function state(): LinkState {
  const existing = globalForDrone.__meydroneLink;
  if (existing && existing.version === LINK_VERSION) return existing;

  // Stale singleton from an earlier module instance (dev hot reload): tear it
  // down so we don't end up with two tickers fighting over the drone.
  if (existing) {
    try {
      if (existing.timer) clearInterval(existing.timer);
      existing.socket?.send(DISCONNECT, RELAY_PORT, RELAY_HOST);
      existing.socket?.close();
    } catch {
      // ignore
    }
    globalForDrone.__meydroneLink = undefined;
  }

  const next: LinkState = {
    version: LINK_VERSION,
    socket: null,
    bound: false,
    timer: null,
    sticks: { ...NEUTRAL_SETPOINT },
    lastSetpointAt: 0,
    headless: false,
    pending: [],
    rearm: false,
    lastAction: null,
    lastActionAt: 0,
    packetsSent: 0,
    telemetryCount: 0,
    lastTelemetry: null,
    lastTelemetryAt: 0,
    lastHeartbeatAt: 0,
    error: null,
    startedAt: Date.now(),
  };

  const socket = createSocket("udp4");

  socket.on("message", (message) => {
    const link = globalForDrone.__meydroneLink;
    if (!link) return;
    link.telemetryCount += 1;
    link.lastTelemetry = decodeTelemetry(new Uint8Array(message));
    link.lastTelemetryAt = Date.now();
    link.error = null;
  });

  socket.on("error", (error) => {
    const link = globalForDrone.__meydroneLink;
    if (!link) return;
    link.error = error.message;
    link.bound = false;
  });

  socket.on("listening", () => {
    const link = globalForDrone.__meydroneLink;
    if (!link) return;
    link.bound = true;
  });

  next.socket = socket;

  globalForDrone.__meydroneLink = next;

  socket.bind(0, "0.0.0.0");

  const tick = () => {
    const link = globalForDrone.__meydroneLink;
    if (!link || !link.socket || !link.bound) return;

    const now = Date.now();

    // Failsafe: a controller that stops posting gets neutral sticks, not the
    // last command.
    if (now - link.lastSetpointAt > SETPOINT_TIMEOUT_MS) {
      link.sticks = { ...NEUTRAL_SETPOINT };
    }

    let flags1 = 0;
    const phase = link.pending[0];
    if (phase) {
      flags1 = phase.flags1;
      phase.remaining -= 1;
      if (phase.remaining <= 0) {
        link.pending.shift();
        link.lastAction = phase.action;
        link.lastActionAt = now;
        // A motor cut disarms the controller: the next take-off has to
        // recalibrate the gyro before it will lift.
        if (phase.action === "stop") link.rearm = true;
        if (phase.action === "onekey" || phase.action === "calibrate") link.rearm = false;
      }
    }

    // Altitude hold is always on — the official app never sends a frame
    // without it.
    let flags2 = GL_ALT_HOLD;
    if (link.headless) flags2 |= GL_HEADLESS;

    try {
      const packet = encodeControlPacket(link.sticks, flags1, flags2);
      link.socket.send(packet, RELAY_PORT, RELAY_HOST);
      link.packetsSent += 1;

      if (now - link.lastHeartbeatAt >= HEARTBEAT_MS) {
        link.socket.send(HEARTBEAT, RELAY_PORT, RELAY_HOST);
        link.lastHeartbeatAt = now;
      }
    } catch (error) {
      link.error = error instanceof Error ? error.message : String(error);
    }
  };

  next.timer = setInterval(tick, TICK_MS);

  return next;
}

export function pushSetpoint(sticks: StickSetpoint): DroneStatus {
  const link = state();
  link.sticks = sticks;
  link.lastSetpointAt = Date.now();
  return getStatus(link);
}

export function queueAction(action: DroneAction): DroneStatus {
  const link = state();
  const spec = ACTION_FLAGS[action];

  if (action === "onekey" && link.rearm) {
    // Re-arm: gyro calibration first (2000 ms), then the take-off pulse.
    link.pending = [
      { action: "calibrate", flags1: GL_CALIBRATE, remaining: ACTION_FLAGS.calibrate.ticks },
      { action: "onekey", flags1: GL_ONE_KEY, remaining: spec.ticks },
    ];
    link.rearm = false;
  } else {
    link.pending = [{ action, flags1: spec.flags1, remaining: spec.ticks }];
  }

  return getStatus(link);
}

export function setHeadless(enabled: boolean): DroneStatus {
  const link = state();
  link.headless = enabled;
  return getStatus(link);
}

export function isAction(value: unknown): value is DroneAction {
  return value === "onekey" || value === "stop" || value === "calibrate" || value === "flip";
}

export function getStatus(link: LinkState = state()): DroneStatus {
  const now = Date.now();
  const telemetryAgeMs =
    link.lastTelemetryAt > 0 ? now - link.lastTelemetryAt : null;

  return {
    relay: { host: RELAY_HOST, port: RELAY_PORT },
    bound: link.bound,
    linkUp: telemetryAgeMs !== null && telemetryAgeMs < LINK_FRESH_MS,
    telemetryAgeMs,
    packetsSent: link.packetsSent,
    telemetryCount: link.telemetryCount,
    telemetry: link.lastTelemetry,
    headless: link.headless,
    rearm: link.rearm,
    lastAction: link.lastAction,
    sticks: { ...link.sticks },
    lastSetpointAgeMs: link.lastSetpointAt > 0 ? now - link.lastSetpointAt : null,
    error: link.error,
    uptimeMs: now - link.startedAt,
  };
}

/** Best-effort clean shutdown — used by tests, not by the page. */
export function shutdown(): void {
  const link = globalForDrone.__meydroneLink;
  if (!link) return;
  if (link.timer) clearInterval(link.timer);
  try {
    link.socket?.send(DISCONNECT, RELAY_PORT, RELAY_HOST);
    link.socket?.close();
  } catch {
    // ignore
  }
  globalForDrone.__meydroneLink = undefined;
}
