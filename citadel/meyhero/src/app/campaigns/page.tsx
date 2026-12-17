import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { fetchCommonsPhoto } from "@/lib/commons";
import { getApplications, getCampaigns } from "@/lib/server-data";
import { myHero } from "@/lib/session";
import AcceptancesPanel from "@/components/AcceptancesPanel";
import ApplyForm from "@/components/ApplyForm";
import RealtimeRefresh from "@/components/RealtimeRefresh";

export const metadata: Metadata = {
  title: "Campaigns",
  description: "Apply to join MeyHero as a campaign hero — influencers and celebrities trade posts for verified deeds.",
  alternates: { canonical: "/campaigns" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function CampaignsPage() {
  const [campaigns, applications, me] = await Promise.all([
    getCampaigns(),
    getApplications(),
    myHero(),
  ]);
  const pending = applications.filter((a) => a.status === "pending");
  const accepted = applications.filter((a) => a.status === "accepted");

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyhero_applications"]} />
      <MeyPageHeader
        align="left"
        kicker="🔥 Fire seat"
        title="Campaigns — the founding funnel"
        description={
          <p>
            Anyone can develop a power here. Influencers and celebrities: apply, get accepted,
            and your hero profile takes office on the same board as every neighbour — ranked
            by verified deeds, never reach.
          </p>
        }
      />

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {await Promise.all(
          campaigns.map(async (c) => {
            const photo = c.commons_query ? await fetchCommonsPhoto(c.commons_query) : null;
            return (
              <MeyCard key={c.id} className="overflow-hidden text-left" style={{ padding: 0 }}>
                {photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo.url} alt={c.title} className="h-44 w-full object-cover" loading="lazy" />
                )}
                <div className="p-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--mey-warning)" }}>
                    Mission · {c.target_kind}
                  </p>
                  <h2 className="mb-2 mt-1 text-xl font-bold" style={{ color: "var(--mey-text)" }}>
                    {c.title}
                  </h2>
                  <p className="mb-5 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                    {c.brief}
                  </p>
                  <ApplyForm campaigns={campaigns} fixedCampaignId={c.id} />
                </div>
              </MeyCard>
            );
          }),
        )}
      </div>

      <div className="mt-14 grid gap-6 lg:grid-cols-2">
        <div>
          <MeyPageHeader
            align="left"
            title="Acceptances"
            description={
              me ? (
                <p>Run the funnel: accepting an application creates that hero&apos;s profile on the spot.</p>
              ) : (
                <p>Sign in as a founding hero to run acceptances. Browsing the funnel is public.</p>
              )
            }
          />
          <div className="mt-6">
            {me ? (
              <AcceptancesPanel applications={pending} />
            ) : (
              <MeyCard className="p-6 text-left">
                <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  {pending.length} application{pending.length === 1 ? "" : "s"} waiting in the funnel.
                  Founding heroes sign in to accept and seat new campaign heroes.
                </p>
              </MeyCard>
            )}
          </div>
        </div>
        <div>
          <MeyPageHeader
            align="left"
            title="Seated campaign heroes"
            description={<p>Accepted applications — profiles created, office awaiting first verified deed.</p>}
          />
          <div className="mt-6 flex flex-col gap-3">
            {accepted.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                None seated yet — the first acceptance writes history here.
              </p>
            ) : (
              accepted.map((a) => (
                <MeyCard key={a.id} className="p-4 text-left">
                  <span className="font-semibold" style={{ color: "var(--mey-text)" }}>
                    {a.name || a.email}
                  </span>
                  <span className="ml-2 font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
                    {a.path}
                    {a.city ? ` · ${a.city}` : ""} · seated
                  </span>
                </MeyCard>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
