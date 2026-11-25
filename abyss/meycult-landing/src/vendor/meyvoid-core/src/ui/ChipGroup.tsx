import { cn } from "../cn";

/** Generic single-select chip group. Palette comes from the host brand theme. */
export function ChipGroup({
  options,
  selected,
  onChange,
}: {
  options: { label: string; value: string }[];
  selected: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex gap-1.5 flex-wrap">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={cn(
            "px-3 py-1 rounded-full text-xs font-medium transition-all border",
            selected === opt.value
              ? "bg-accent/20 border-accent/30 text-accent"
              : "border-line text-text-muted hover:text-text/70",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
