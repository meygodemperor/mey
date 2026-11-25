import { GlowCard } from "@meygod/core";
import { mapsUrlForBar, type BarEntry } from "@/surveys/jedi-master-keagon";
import { MapPin } from "@/components/ui";

export function BarCard({ bar, selected, onToggle }: { bar: BarEntry; selected?: boolean; onToggle?: () => void }) {
  const inner = (
    <div className={`flex gap-4 items-start p-5 rounded-xl border ${selected ? "border-accent bg-accent/10" : "border-line bg-black/20"}`}>
      <MapPin />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading uppercase tracking-[0.12em] text-text">{bar.name}</h3>
          <span className="text-[10px] font-mono text-text-muted">{bar.price}</span>
        </div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-text-muted mt-0.5">{bar.area}</p>
        <p className="text-sm text-text-muted mt-2 leading-relaxed">{bar.blurb}</p>
        <p className="text-[10px] font-mono text-text-muted mt-2">{bar.hours}</p>
        <div className="flex flex-wrap gap-3 mt-3 text-xs">
          {bar.site && <a className="text-accent hover:underline" href={bar.site} target="_blank" rel="noreferrer">Official</a>}
          {bar.ig && <a className="text-accent hover:underline" href={bar.ig} target="_blank" rel="noreferrer">Instagram</a>}
          <a className="text-accent hover:underline" href={mapsUrlForBar(bar)} target="_blank" rel="noreferrer">Maps + photos</a>
        </div>
      </div>
    </div>
  );
  if (!onToggle) return <GlowCard className="rounded-xl" gradientColor="#ff0606" gradientOpacity={0.15}>{inner}</GlowCard>;
  return (
    <button type="button" onClick={onToggle} className="text-left w-full cursor-pointer">
      <GlowCard className="rounded-xl" gradientColor="#ff0606" gradientOpacity={0.15}>{inner}</GlowCard>
    </button>
  );
}
