import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import SeatTabs from "@/components/SeatTabs";
import { myProfile } from "@/lib/session";
import { getAnnouncements, getMyMembership } from "@/lib/server-data";
import { FOUNDING_PITCH } from "@/lib/site";
import { formatDateShort } from "@/lib/format";

export const metadata = {
  title: "Sanctuary doors",
  description: "Pick a direction — the seven seats of MeyCitadel, air enthroned.",
  alternates: { canonical: "/dashboard" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function DashboardPage() {
  const [me, membership, announcements] = await Promise.all([
    myProfile(),
    getMyMembership(),
    getAnnouncements(),
  ]);
  const pinned = announcements.find((a) => a.pinned) ?? announcements[0];

  return (
    <section className={SECTION}>
      <MeyPageHeader
        align="left"
        kicker="💨 Air enthroned — pick a direction"
        title={me ? `Welcome in, ${me.display_name.split(" ")[0]}.` : "Welcome in."}
        description={
          <p>
            The mandala is the door. Air rests selected; pick an eye and you are in that seat —
            Today runs the house, Practice keeps the training, Call carries the house voice.
          </p>
        }
      />

      {/* Flow clearance is kit-owned: SeatTabs' flowSpacer (stage variant)
          reserves the expanded mandala stage's full viewport in flow, so
          the cards below never sit under it — no hand-rolled height. */}
      <div className="relative mt-8">
        <SeatTabs selector />
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
            From the house
          </p>
          {pinned ? (
            <>
              <h2 className="mt-2 mb-1 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
                {pinned.title}
              </h2>
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {pinned.body}
              </p>
              <p className="mt-3 text-sm">
                <Link href="/call" className="underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
                  Read the Call board
                </Link>
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              The board is quiet today.
            </p>
          )}
        </MeyCard>

        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
            Your standing
          </p>
          {membership ? (
            <>
              <h2 className="mt-2 mb-1 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
                {membership.tier}
              </h2>
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {membership.nights} room-night{membership.nights === 1 ? "" : "s"} · {membership.stays} stay
                {membership.stays === 1 ? "" : "s"} · renews {formatDateShort(membership.renews_on)}
              </p>
              <p className="mt-3 text-sm">
                <Link href="/membership" className="underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
                  Membership and the house menu
                </Link>
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No stays yet — a Day Guest until the first nights land.
            </p>
          )}
          <p className="mt-3 text-sm italic" style={{ color: "var(--mey-text-muted)" }}>
            “{FOUNDING_PITCH.split(". ")[2]}”
          </p>
        </MeyCard>
      </div>
    </section>
  );
}
