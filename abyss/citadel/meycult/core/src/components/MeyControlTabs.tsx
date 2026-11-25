"use client";

export interface MeyControlTab {
  id: string;
  label: string;
}

export interface MeyControlTabsProps {
  tabs: MeyControlTab[];
  /** Active tab id. */
  value: string;
  onChange: (id: string) => void;
  /** Cult accent — tints the active tab. */
  color?: string;
  className?: string;
}

/**
 * MeyControlTabs — the console tab bar shared by the control pages. A ruled
 * strip; the active tab is tinted to the owning cult.
 */
export default function MeyControlTabs({
  tabs,
  value,
  onChange,
  color = "var(--color-accent)",
  className = "",
}: MeyControlTabsProps) {
  return (
    <div
      role="tablist"
      className={`flex items-stretch gap-1 border-b border-line/40 ${className}`}
    >
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className="relative -mb-px px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] transition-colors"
            style={{
              fontFamily: "var(--font-heading)",
              color: active ? color : "var(--color-text-muted)",
            }}
          >
            {t.label}
            <span
              aria-hidden="true"
              className="absolute inset-x-2 bottom-0 h-0.5 rounded-full transition-opacity"
              style={{ background: color, opacity: active ? 1 : 0 }}
            />
          </button>
        );
      })}
    </div>
  );
}
