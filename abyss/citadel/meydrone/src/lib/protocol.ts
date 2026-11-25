/**
 * MeyDrone wire protocol — the CooingDV / KY-UFO "GL" control plane.
 *
 * Control packet (21 bytes, UDP 7099):
 *   03 66 14 <roll> <pitch> <throttle> <yaw> <flags1> <flags2>
 *   00 00 00 00 00 00 00 00 00 00 <xor> 99
 *
 * `<xor>` is the XOR of roll..flags2. Sticks centre on 128.
 * The 1 Hz keep-alive is `01 01`; leaving control mode is `08 01`.
 */

export const AXIS_CENTER = 128;
export const AXIS_MIN = 1;
export const AXIS_MAX = 255;

export const HEARTBEAT = Uint8Array.of(0x01, 0x01);
export const DISCONNECT = Uint8Array.of(0x08, 0x01);

/** GL flag byte 1. Take-off and land share the one-key bit. */
export const GL_ONE_KEY = 0x01;
export const GL_STOP = 0x02;
export const GL_CALIBRATE = 0x04;
export const GL_FLIP = 0x08;
/** GL flag byte 2. */
export const GL_HEADLESS = 0x01;
/** GL flag byte 2 — fixed-height / altitude hold. The official app always sets it. */
export const GL_ALT_HOLD = 0x02;

export interface StickSetpoint {
  /** -1 (left) … 1 (right) */
  roll: number;
  /** -1 (back) … 1 (forward) */
  pitch: number;
  /** -1 (descend) … 1 (climb) */
  throttle: number;
  /** -1 (counter-clockwise) … 1 (clockwise) */
  yaw: number;
}

export const NEUTRAL_SETPOINT: StickSetpoint = {
  roll: 0,
  pitch: 0,
  throttle: 0,
  yaw: 0,
};

export type DroneAction = "onekey" | "stop" | "calibrate" | "flip";

export interface Telemetry {
  id: number;
  hex: string;
  ascii: string;
  at: number;
}

const DEADZONE = 0.04;

/** Normalised stick → wire byte. 0 lands exactly on the 128 centre. */
export function axisToByte(value: number): number {
  const clamped = Math.max(-1, Math.min(1, Number.isFinite(value) ? value : 0));
  if (Math.abs(clamped) <= DEADZONE) return AXIS_CENTER;
  const byte = Math.round(AXIS_CENTER + clamped * (AXIS_MAX - AXIS_CENTER));
  return Math.max(AXIS_MIN, Math.min(AXIS_MAX, byte));
}

export function byteToAxis(byte: number): number {
  return (byte - AXIS_CENTER) / (AXIS_MAX - AXIS_CENTER);
}

export function encodeControlPacket(
  sticks: StickSetpoint,
  flags1 = 0,
  flags2 = 0,
): Uint8Array {
  const roll = axisToByte(sticks.roll);
  const pitch = axisToByte(sticks.pitch);
  const throttle = axisToByte(sticks.throttle);
  const yaw = axisToByte(sticks.yaw);

  const body = Uint8Array.of(
    0x66,
    0x14,
    roll,
    pitch,
    throttle,
    yaw,
    flags1 & 0xff,
    flags2 & 0xff,
  );

  let checksum = 0;
  for (const byte of body.subarray(2)) checksum ^= byte;

  // 21 bytes, trailer is ten zero bytes, xor, then 0x99:
  //   03 66 14 r p t y f1 f2 00*10 <xor> 99
  const packet = new Uint8Array(21);
  packet[0] = 0x03;
  packet.set(body, 1);
  packet[19] = checksum & 0xff;
  packet[20] = 0x99;
  return packet;
}

export function decodeTelemetry(packet: Uint8Array): Telemetry {
  let ascii = "";
  for (const byte of packet) {
    ascii += byte >= 0x20 && byte <= 0x7e ? String.fromCharCode(byte) : "·";
  }
  return {
    id: packet[0] ?? 0,
    hex: Array.from(packet, (b) => b.toString(16).padStart(2, "0")).join(" "),
    ascii,
    at: Date.now(),
  };
}

export function sanitiseSetpoint(input: unknown): StickSetpoint {
  const raw = (input ?? {}) as Partial<Record<keyof StickSetpoint, unknown>>;
  const read = (key: keyof StickSetpoint): number => {
    const value = Number(raw[key]);
    if (!Number.isFinite(value)) return 0;
    return Math.max(-1, Math.min(1, value));
  };
  return {
    roll: read("roll"),
    pitch: read("pitch"),
    throttle: read("throttle"),
    yaw: read("yaw"),
  };
}
