"use client";

/** PillRow — a score rendered as five comic pills. Value is the /5 mark:
 * 0–5 fills that many; 6 (boon) fills all five and animates every pill. */
export default function PillRow({
  value,
  brand,
  size = "md",
  className = "",
}: {
  value: number;
  brand: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const filled = Math.max(0, Math.min(5, Math.round(value)));
  const boon = value >= 6;
  const dim = size === "sm" ? "h-2.5 w-2.5" : "h-3.5 w-3.5";
  return (
    <span
      className={`inline-flex items-center gap-1 ${className}`}
      role="img"
      aria-label={`${Math.round(value)} out of 5${boon ? ", boon" : ""}`}
    >
      {Array.from({ length: 5 }, (_, i) => {
        const on = i < filled;
        return (
          <span
            key={i}
            className={`block rounded-[3px] border-2 border-[#1a0b0b] ${dim} ${
              on && boon ? "pill-boon" : ""
            }`}
            style={{
              background: on ? brand : "#fff",
              animationDelay: on && boon ? `${i * 80}ms` : undefined,
              ...(on ? ({ "--pill-brand": brand } as React.CSSProperties) : {}),
            }}
          />
        );
      })}
    </span>
  );
}
