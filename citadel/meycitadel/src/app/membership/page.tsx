import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import SeatTabs from "@/components/SeatTabs";
import { myProfile } from "@/lib/session";
import { getMemberships } from "@/lib/server-data";
import { formatDateShort, formatNumber } from "@/lib/format";

export const metadata = {
  title: "Membership — tiers from stays",
  description: "Membership tiers derived from room-nights stayed at the sanctuary, with renewal dates.",
  alternates: { canonical: "/membership" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

const LADDER = [
  { tier: "Day Guest", rule: "0 room-nights" },
  { tier: "Resident", rule: "1–6 room-nights" },
  { tier: "Regular", rule: "7–21 room-nights" },
  { tier: "Sanctuary Keeper", rule: "22+ room-nights" },
];

export default async function MembershipPage() {
  const [me, memberships] = await Promise.all([myProfile(), getMemberships()]);
  const mine = memberships.find((m) => m.profile_id === me?.id);

  return (
    <section className={SECTION}>
      <SeatTabs />
      <MeyPageHeader
        align="left"
        kicker="☁ Sky seat — Membership"
        title="Standing, earned by staying"
        description={
          <p>
            There is no stored tier to buy or drift: your standing is counted from the nights you
            have actually slept in the house, and renews 180 days after your last stay ends.
          </p>
        }
      />

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
            Your standing
          </p>
          {mine ? (
            <>
              <h2 className="mt-2 mb-1 text-2xl font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
                {mine.tier}
              </h2>
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {formatNumber(mine.nights)} room-night{mine.nights === 1 ? "" : "s"} · {formatNumber(mine.stays)} stay
                {mine.stays === 1 ? "" : "s"}
                {mine.last_stay_end ? ` · last stay ended ${formatDateShort(mine.last_stay_end)}` : ""}
                {" · "}renews {formatDateShort(mine.renews_on)}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No stays counted yet.
            </p>
          )}
          <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Founders receive the Seeding Reward when the first sanctuary opens:{" "}
            <strong style={{ color: "var(--mey-text)" }}>first programme free</strong> — the first
            superhero spiritual training programme at the Cape Town sanctuary, at no cost.
          </p>
        </MeyCard>

        <MeyCard>
          <h2 className="mt-0 mb-3 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            The ladder
          </h2>
          <ul className="grid gap-2">
            {LADDER.map((r) => (
              <li
                key={r.tier}
                className="flex items-baseline justify-between gap-3 rounded border px-3 py-2 text-sm"
                style={{
                  background: mine?.tier === r.tier ? "color-mix(in srgb, var(--mey-accent) 12%, transparent)" : "var(--mey-surface-muted)",
                  borderColor: "var(--mey-line)",
                  color: "var(--mey-text)",
                }}
              >
                <strong>{r.tier}</strong>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>{r.rule}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {me?.kind === "keeper"
              ? "As keeper you see the whole house roll below."
              : "You see only your own standing here."}
          </p>
        </MeyCard>
      </div>

      {memberships.length > 0 && (
        <MeyCard className="mt-4">
          <h2 className="mt-0 mb-3 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            {me?.kind === "keeper" ? "The house roll" : "Standing on the board"}
          </h2>
          <ul className="grid gap-2">
            {memberships.map((m) => (
              <li key={m.profile_id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm" style={{ color: "var(--mey-text)" }}>
                <strong>{m.display_name}</strong>
                <span style={{ color: "var(--mey-accent)" }}>{m.tier}</span>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {formatNumber(m.nights)} nights · renews {formatDateShort(m.renews_on)}
                </span>
              </li>
            ))}
          </ul>
        </MeyCard>
      )}

      <MeyCard className="mt-4">
        <h2 className="mt-0 mb-1 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
          Members area — house menu
        </h2>
        <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Cannabis is in the house for adult guests. The menu inside is information for adults
          only — nothing is sold through MeyCitadel in v1.
        </p>
        <p className="mt-3 text-sm">
          <Link href="/house-menu" className="underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
            Open the house menu (18+)
          </Link>
        </p>
      </MeyCard>
    </section>
  );
}
