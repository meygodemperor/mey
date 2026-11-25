import { cn } from "../cn";

/** Generic tab pill bar. Palette (bg-surface, accent) comes from the host brand theme. */
export function TabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string; icon?: string }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex items-center gap-1 bg-surface/60 rounded-lg p-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "px-4 py-1.5 rounded-md text-xs font-medium transition-all",
            active === t.id
              ? "bg-accent/20 text-accent border border-accent/30"
              : "text-text-muted hover:text-text/70",
          )}
        >
          {t.icon && <span className="mr-1">{t.icon}</span>}
          {t.label}
        </button>
      ))}
    </div>
  );
}
