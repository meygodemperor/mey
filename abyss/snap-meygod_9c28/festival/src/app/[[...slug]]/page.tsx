import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CANON_FESTIVAL_EVENT,
  CardGrid,
  FestivalDivider,
  FestivalHero,
  FestivalPanel,
  HypeRow,
  InlineBrand,
  WhereWhen,
  WitnessRsvp,
  festivalDayLabel,
  festivalIso,
  nextFestivalStart,
  type FestivalEvent,
} from "@meygod/core";
import { getFestivalEvent } from "@/events/registry";
import { StoneLink } from "@/components/ui";
import SigilStill from "@/components/SigilStill";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://festival.meygod.com";

function withComputedCanon(): FestivalEvent {
  const next = nextFestivalStart(new Date());
  const dayLabel = festivalDayLabel(next);
  return {
    ...CANON_FESTIVAL_EVENT,
    dayLabel,
    countdownTarget: festivalIso(next),
    shareTitle: `MeyGOD Festival — Gamified Religion. ${dayLabel}. All are welcome. None are exempt.`,
    shareUrl: `${SITE_URL}/festival`,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!slug || slug.length === 0) {
    return { title: "MeyGOD Festival", description: "Gamified Religion. Every second Sunday." };
  }
  const event = getFestivalEvent(slug);
  if (!event) return {};
  return {
    title: event.title,
    description: `${event.dayLabel} · ${event.venue}, ${event.city}. ${event.tagline}.`,
    openGraph: { title: event.title },
  };
}

export default async function FestivalPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const isCanon = !slug || slug.length === 0;
  const event = isCanon ? withComputedCanon() : getFestivalEvent(slug);
  if (!event) notFound();
  const s = event.sections;

  return (
    <main className="relative z-10 mx-auto max-w-5xl px-5 pb-20">
      <FestivalHero
        godWord={event.godWord}
        godHref={isCanon ? "/festival/countdown" : undefined}
        godAria={isCanon ? "Watch the hour approach — open the Vigil" : undefined}
        tagline={event.tagline}
        countdownTarget={event.countdownTarget}
        dateLine={event.dayLabel ? `${event.dayLabel} · ${event.timeLabel}` : undefined}
        shareTitle={event.shareTitle}
        shareUrl={event.shareUrl}
        sigil={<SigilStill />}
        extraCta={
          !isCanon ? (
            <StoneLink href={`${process.env.NEXT_PUBLIC_SURVEY_URL || "https://survey.meygod.com"}/jedi-master-keagon`}>
              Take the survey
            </StoneLink>
          ) : undefined
        }
      />

      <section className="mb-16">
        <FestivalPanel>
          <WhereWhen
            dayLabel={event.dayLabel}
            venue={event.venue}
            city={event.city}
            timeLabel={event.timeLabel}
            mapsUrl={event.mapsUrl}
            footNote={event.footNote}
            map={event.mapImage}
          />

          <FestivalDivider />

          <div>
            <h2 className="section-title text-center">{s.worldTitle}</h2>
            <p className="section-subtitle">{s.worldSubtitle}</p>
            <CardGrid cards={s.world} cols={3} />
            {s.worldFoot && <p className="text-xs text-text-muted text-center mt-6">{s.worldFoot}</p>}
          </div>

          {isCanon && (
            <>
              <FestivalDivider />

              <div>
                <h2 className="section-title text-center">{s.beatsTitle}</h2>
                <p className="section-subtitle">{s.beatsSubtitle}</p>
                <CardGrid cards={s.beats} cols={2} />
              </div>
            </>
          )}

          <FestivalDivider />

          <HypeRow
            title={isCanon ? <>What is <InlineBrand />?</> : s.hypeTitle}
            body={s.hypeBody}
            buttons={s.hypeButtons}
            qr={event.qrImage}
          />

          {isCanon && (
            <>
              <FestivalDivider />

              <div>
                <h2 className="section-title text-center">{s.pillarsTitle}</h2>
                <p className="section-subtitle">{s.pillarsSubtitle}</p>
                <CardGrid cards={s.pillars} cols={3} />
                {s.pillarsFoot && (
                  <p className="text-xs text-text-muted text-center mt-6 leading-relaxed max-w-2xl mx-auto">
                    {s.pillarsFoot}
                  </p>
                )}
              </div>
            </>
          )}
        </FestivalPanel>
      </section>

      <section className="mb-16">
        <FestivalPanel>
          <WitnessRsvp
            copy={event.witness}
            successLine={event.witness.successLine}
            onRsvp={async () => {
              "use server";
              // TODO(BACKEND): insert into meygod_festival_rsvps (canon) / survey witness (events).
              return {};
            }}
          />
        </FestivalPanel>
      </section>
    </main>
  );
}
