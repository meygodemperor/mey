"use client";

import { useCallback, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

export interface MeyDroneStickProps {
  label: string;
  caption: string;
  xLabel: string;
  yLabel: string;
  value: { x: number; y: number };
  onChange: (x: number, y: number) => void;
  disabled?: boolean;
}

function clampUnit(x: number, y: number): { x: number; y: number } {
  const r = Math.hypot(x, y);
  if (r <= 1) return { x, y };
  return { x: x / r, y: y / r };
}

const MONO = "font-[ui-monospace,SFMono-Regular,Menlo,monospace]";
const HEADING = "font-[var(--font-heading,inherit)]";

export function MeyDroneStick({
  label,
  caption,
  xLabel,
  yLabel,
  value,
  onChange,
  disabled = false,
}: MeyDroneStickProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(false);

  const updateFromEvent = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const pad = padRef.current;
      if (!pad) return;
      const rect = pad.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      const next = clampUnit(nx, ny);
      onChange(Number(next.x.toFixed(3)), Number(next.y.toFixed(3)));
    },
    [onChange],
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      activeRef.current = true;
      updateFromEvent(event);
    },
    [disabled, updateFromEvent],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!activeRef.current || disabled) return;
      updateFromEvent(event);
    },
    [disabled, updateFromEvent],
  );

  const handleRelease = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    onChange(0, 0);
  }, [onChange]);

  const xPercent = Math.round(value.x * 100);
  const yPercent = Math.round(value.y * 100);

  return (
    <div className="grid w-full justify-items-center gap-[0.6rem] data-[disabled=true]:opacity-45" data-disabled={disabled ? "true" : undefined}>
      <div className="grid gap-[0.1rem] text-center">
        <span className={`${HEADING} text-[0.8rem] tracking-[0.2em] uppercase`}>{label}</span>
        <span className="text-[0.7rem] text-muted-foreground">{caption}</span>
      </div>

      <div
        ref={padRef}
        className="relative aspect-square w-[min(100%,250px)] cursor-grab touch-none rounded-full border-2 border-foreground bg-[radial-gradient(circle_at_50%_50%,color-mix(in_srgb,var(--color-primary)_12%,transparent)_0_34%,transparent_35%),var(--color-card)] shadow-[5px_5px_0_var(--color-foreground)] select-none active:cursor-grabbing"
        role="group"
        aria-label={`${label} stick`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handleRelease}
        onPointerCancel={handleRelease}
        onLostPointerCapture={handleRelease}
      >
        <span aria-hidden="true" className="absolute inset-[22%] rounded-full border border-dashed border-[color-mix(in_srgb,var(--color-foreground)_45%,transparent)]" />
        <span aria-hidden="true" className="absolute top-1/2 right-[6%] left-[6%] h-px bg-[color-mix(in_srgb,var(--color-foreground)_22%,transparent)]" />
        <span aria-hidden="true" className="absolute top-[6%] bottom-[6%] left-1/2 w-px bg-[color-mix(in_srgb,var(--color-foreground)_22%,transparent)]" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-[52px] w-[52px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground bg-primary shadow-[3px_3px_0_var(--color-foreground)] transition-[left,top] duration-40"
          style={{
            left: `${50 + value.x * 40}%`,
            top: `${50 - value.y * 40}%`,
          }}
        />
      </div>

      <dl className="m-0 flex gap-4 text-[0.72rem] tracking-[0.08em] uppercase">
        <div className="flex gap-[0.35rem]">
          <dt className="text-muted-foreground">{xLabel}</dt>
          <dd className="m-0 font-semibold tabular-nums">{xPercent > 0 ? `+${xPercent}` : xPercent}%</dd>
        </div>
        <div className="flex gap-[0.35rem]">
          <dt className="text-muted-foreground">{yLabel}</dt>
          <dd className="m-0 font-semibold tabular-nums">{yPercent > 0 ? `+${yPercent}` : yPercent}%</dd>
        </div>
      </dl>
    </div>
  );
}
