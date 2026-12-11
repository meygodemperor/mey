import { MeyCard } from "@meymatrix/ui";
import type { HeroCardData } from "@/lib/board-types";

/**
 * HeroCardView — the public Hero Card: avatar, derived rank from the
 * acts ledger, badges earned, stewardship offices, and the deed
 * timeline. Pure presentational (server or client parents).
 */
export default function HeroCardView({ card }: { card: HeroCardData }) {
  const initials = card.displayName.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <MeyCard className="p-6 text-left" data-hero-card>
      <div className="flex flex-wrap items-start gap-4">
        {card.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.avatarUrl} alt={`${card.displayName} avatar`} className="h-20 w-20 rounded-2xl object-cover object-top" style={{ border: "1px solid var(--mey-line-strong)" }} />
        ) : (
          <span className="flex h-20 w-20 items-center justify-center rounded-2xl text-2xl font-bold"
            style={{ border: "1px solid var(--dir-accent, #ff4400)", color: "var(--dir-accent, #ff4400)" }} aria-hidden>
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
            Hero Card · Legion roll
            {card.isCustodian ? " · Vision custodian" : ""}
            {card.isMentor ? " · Mentor" : ""}
          </p>
          <h3 className="mt-1 text-2xl font-bold" style={{ color: "var(--mey-text)" }}>
            {card.displayName}{" "}
            <span className="font-mono text-sm font-normal" style={{ color: "var(--mey-text-muted)" }}>{card.handle}</span>
          </h3>
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {card.wardName}{card.corps ? ` · ${card.corps} corps` : ""}{card.town && card.town !== card.wardName ? ` · ${card.town}` : ""}
          </p>
          {card.skill && <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{card.skill}</p>}
          {card.lookingFor && <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>Looking for: {card.lookingFor}</p>}
        </div>
        <div className="flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-lg" style={{ border: "1px solid var(--dir-accent, #ff4400)" }} aria-label={`Rank ${card.rank} — ${card.rankTitle}`}>
          <span className="text-3xl leading-none font-bold" style={{ color: "var(--dir-accent, #ff4400)" }}>{card.rank}</span>
          <span className="mt-1 font-mono text-[8px] tracking-[0.2em]" style={{ color: "var(--mey-text-muted)" }}>{card.rankTitle.toUpperCase()}</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
        <div className="min-w-0">
          <p className="font-mono text-[10px] leading-tight break-words uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>Points minted</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--dir-accent, #ff4400)" }}>{card.points}</p>
        </div>
        <div className="min-w-0">
          <p className="font-mono text-[10px] leading-tight break-words uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>Verified acts</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--mey-text)" }}>{card.verifiedActs}</p>
        </div>
        <div className="min-w-0">
          <p className="font-mono text-[10px] leading-tight break-words uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>Endorsements received</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--mey-text)" }}>{card.endorsementsReceived}</p>
        </div>
      </div>

      <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
        <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>Badges</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {card.badges.map((b) => (
            <li key={b.slug} title={b.description}
              className="rounded-full border px-3 py-1 text-xs"
              style={b.earned
                ? { borderColor: "var(--dir-accent, #ff4400)", color: "var(--mey-text)" }
                : { borderColor: "var(--mey-line)", color: "var(--mey-text-muted)", opacity: 0.55 }}>
              {b.earned ? "◆ " : ""}{b.label}
            </li>
          ))}
        </ul>
      </div>

      {card.offices.length > 0 && (
        <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>
            Offices held · stewardship record
          </p>
          <ul className="mt-2 grid gap-1.5 text-sm">
            {card.offices.map((o, i) => (
              <li key={i} style={{ color: "var(--mey-text-muted)" }}>
                <strong style={{ color: "var(--mey-text)" }}>{o.office}</strong> · {o.agencyName}
                {o.startedOn ? ` · from ${o.startedOn}` : ""}
                {o.endedOn ? ` · to ${o.endedOn}` : ""}
                {o.note ? <span className="block text-xs">{o.note}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </MeyCard>
  );
}
