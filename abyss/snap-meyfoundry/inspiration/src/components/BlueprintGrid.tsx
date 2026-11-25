import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

export interface BlueprintSettings {
  grid: number;
  line: string;
  opacity: number;
  major: boolean;
  majorOpacity: number;
  fade: boolean;
}

export const DEFAULT_BLUEPRINT: BlueprintSettings = {
  grid: 28,
  line: "#a855f7",
  opacity: 0.14,
  major: true,
  majorOpacity: 0.22,
  fade: true,
};

export default function BlueprintGrid({
  settings = DEFAULT_BLUEPRINT,
  enabled = true,
}: {
  settings?: BlueprintSettings;
  enabled?: boolean;
}) {
  if (!enabled) return null;
  const style = {
    "--bp-grid": `${settings.grid}px`,
    "--bp-line": settings.line,
    "--bp-opacity": String(settings.opacity),
    "--bp-major-opacity": String(settings.majorOpacity),
  } as CSSProperties;
  return (
    <div
      className={cn("blueprint-grid", settings.fade ? "blueprint-grid--fade" : "blueprint-grid--no-fade")}
      style={style}
      aria-hidden
    >
      <div className="blueprint-grid__fine" />
      {settings.major && <div className="blueprint-grid__major" />}
      <div className="blueprint-grid__vignette" />
    </div>
  );
}
