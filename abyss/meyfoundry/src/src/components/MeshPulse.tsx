import type { CSSProperties } from "react";

export interface MeshPulseSettings {
  m1: string;
  m2: string;
  m3: string;
  m4: string;
  accentA: string;
  accentB: string;
  duration: number;
  opacity: number;
  blur: number;
  travel: number;
}

export const DEFAULT_MESH: MeshPulseSettings = {
  m1: "#1a1040",
  m2: "#2a1656",
  m3: "#1a0e28",
  m4: "#251040",
  accentA: "rgba(168, 85, 247, 0.06)",
  accentB: "rgba(204, 0, 255, 0.05)",
  duration: 14,
  opacity: 0.95,
  blur: 0,
  travel: 5,
};

export default function MeshPulse({
  settings = DEFAULT_MESH,
  enabled = true,
}: {
  settings?: MeshPulseSettings;
  enabled?: boolean;
}) {
  if (!enabled) return null;
  const style = {
    "--mesh-m1": settings.m1,
    "--mesh-m2": settings.m2,
    "--mesh-m3": settings.m3,
    "--mesh-m4": settings.m4,
    "--mesh-accent-a": settings.accentA,
    "--mesh-accent-b": settings.accentB,
    "--mesh-dur": `${settings.duration}s`,
    "--mesh-opacity": String(settings.opacity),
    "--mesh-blur": `${settings.blur}px`,
    "--mesh-travel": `${settings.travel}%`,
  } as CSSProperties;
  return <div className="mesh-pulse" style={style} aria-hidden />;
}
