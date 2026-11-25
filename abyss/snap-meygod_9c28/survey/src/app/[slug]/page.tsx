import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActivityFeed, FestivalHero, FundPanel } from "@meygod/core";
import type { FeedEntry } from "@meygod/core";
import { getSurvey } from "@/surveys/registry";
import { StoneLink } from "@/components/ui";
import SigilStill from "@/components/SigilStill";
import { getLiveFeed, getLiveRaised } from "@/lib/supabase/surveys";
import { EventGate } from "./EventGate";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://survey.meygod.com";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const bundle = getSurvey(slug);
  if (!bundle) return {};
  return {
    title: bundle.survey.title,
    description: bundle.survey.description,
    openGraph: { title: bundle.survey.title, description: bundle.survey.description },
  };
}

function mockToFeedEntry(m: { guest: string; attending: boolean; arrival?: string; plusOnes?: number; plusNames?: string[]; bars?: string[]; donatedZar?: number; note?: string }): FeedEntry {
  const lines: FeedEntry["lines"] = [];
  if (m.arrival) lines.push({ label: "Arriving", value: m.arrival });
  if (m.bars?.length) lines.push({ label: "Bars", value: m.bars.join(" · ") });
  const party = m.plusNames?.length ?? m.plusOnes ?? 0;
  if (party) lines.push({ label: "Plus-ones", value: m.plusNames?.length ? m.plusNames.join(", ") : String(party) });
  return { guest: m.guest, attending: m.attending, lines, amount: m.donatedZar, note: m.note };
}

export default async function SurveyHome({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ submitted?: string; guest?: string }>;
}) {
  const { slug } = await params;
  const bundle = getSurvey(slug);
  if (!bundle) notFound();
  const query = await searchParams;
  const submitted = query?.submitted === "1" ? query?.guest : undefined;
  const hero = bundle.survey.hero;
  const fund = bundle.survey.fund;

  // Live-first, mock fallback (pre-migration dev).
  let entries: FeedEntry[] = bundle.feed.map(mockToFeedEntry);
  let raised = bundle.raised;
  let live = false;
  try {
    const [liveFeed, liveRaised] = await Promise.all([getLiveFeed(slug), fund ? getLiveRaised(slug) : Promise.resolve(null)]);
    if (liveFeed.length > 0) {
      entries = liveFeed;
      live = true;
    }
    if (typeof liveRaised === "number") raised = liveRaised;
  } catch {
    /* tables not yet migrated — mocks stand in */
  }

  return (
    <main className="relative z-10 mx-auto max-w-5xl px-5 pb-20">
      <FestivalHero
        godWord={hero.godWord ?? hero.title}
        tagline={hero.kicker ?? bundle.survey.description ?? ""}
        countdownTarget={hero.countdownTarget}
        dateLine={hero.subtitle}
        shareTitle={`Take the ${bundle.survey.title} survey — ${hero.subtitle ?? ""}`}
        shareUrl={`${SITE_URL}/${slug}`}
        sigil={<SigilStill />}
        extraCta={
          <div className="flex flex-col items-center gap-3">
            <StoneLink href={`/${slug}/bars`}>Browse bars</StoneLink>
            {hero.mapsUrl && (
              <a className="text-xs text-accent hover:underline" href={hero.mapsUrl} target="_blank" rel="noreferrer">
                {hero.venue ? `${hero.venue} on Maps` : "View on Maps"}
              </a>
            )}
          </div>
        }
      />

      {fund && (
        <section className="mx-auto max-w-3xl mb-6">
          <FundPanel goal={fund.goal} raised={raised} currency={fund.currency} footnote="Live PayPal total · settles USD, converts via FNB" />
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
        <div className="lg:order-2">
          <EventGate slug={slug} roster={bundle.survey.roster} initialGuest={query?.guest} />
          {submitted && (
            <p className="text-center text-sm text-accent mt-4">Marked, {submitted} — your answers are in the feed below.</p>
          )}
        </div>
        <div className="lg:order-1 flex flex-col gap-6">
          <ActivityFeed entries={entries} highlight={submitted} />
          {!live && (
            <p className="text-center text-[11px] font-mono text-text-muted">mock feed — run the migration for live answers</p>
          )}
        </div>
      </div>
    </main>
  );
}
