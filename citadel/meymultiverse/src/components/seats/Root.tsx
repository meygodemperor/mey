/**
 * Seat selector roots — the mandala opens here (SeatTabs owns that);
 * below it sits the revolving chart (ring population derives from the
 * canon) and the seat's own summary plate with onward links.
 */
"use client";

import Link from "next/link";
import { useBible } from "@/lib/use-bible";
import ChartStage from "@/components/ChartStage";
import { EmptyPlate, PlateLabel, SeatHeader, StatColumns } from "@/components/Plate";
import type { SeatKey } from "@/components/seat/SeatTabs";

const COPY: Record<SeatKey, { eyebrow: string; title: string; lede: string; links: [string, string][] }> = {
  hero: {
    eyebrow: "Sun · Hero",
    title: "Hero studio",
    lede: "Who they are first, then what they can do. Powers are bought from the Academy menu against the pool — totals always derive.",
    links: [["Sheet", "/hero/sheet"], ["Powers", "/hero/powers"], ["People", "/hero/people"]],
  },
  academy: {
    eyebrow: "Fire · Academy",
    title: "Academy",
    lede: "The power menu is yours to write: every power, every ranked tier, what each tier costs. Heroes buy from this menu only.",
    links: [["Power Menu", "/academy/menu"], ["Points Pool", "/academy/pool"]],
  },
  call: {
    eyebrow: "Air · Call",
    title: "Call",
    lede: "Where the workspace talks: who is in, what changed lately, and how offline edits settle.",
    links: [["Members", "/call/members"], ["Activity", "/call/activity"]],
  },
  syndicate: {
    eyebrow: "Water · Syndicate",
    title: "Syndicate bible",
    lede: "Everyone and everything filed in one bible — heroes, places, factions, artefacts, events — with relationships drawn between them.",
    links: [["Bible", "/syndicate/bible"], ["Graph", "/syndicate/graph"], ["Search", "/syndicate/search"]],
  },
  haven: {
    eyebrow: "Earth · Haven",
    title: "Haven",
    lede: "Places live here, each pinned to a plane you name. The atlas plots the pins as your world grows.",
    links: [["Planes & Places", "/haven/planes"], ["Atlas", "/haven/atlas"]],
  },
  council: {
    eyebrow: "Sky · Council",
    title: "Council",
    lede: "Your calendar of named eras, the timeline it orders, and the checker that only ever reports problems in your own canon.",
    links: [["Calendar", "/council/calendar"], ["Timeline", "/council/timeline"], ["Checker", "/council/checker"]],
  },
  sword: {
    eyebrow: "Abyss · Sword",
    title: "Sword",
    lede: "Finished heroes become engraved orbital cards. Pull an issue together from the spine, or export the whole bible as a bundle.",
    links: [["Cards", "/sword/cards"], ["Issues", "/sword/issues"], ["Exports", "/sword/exports"]],
  },
};

export default function SeatRoot({ seat }: { seat: SeatKey }) {
  const bible = useBible();
  const copy = COPY[seat];

  if (!bible.ready) {
    return (
      <div className="mm-page mm-selector-pad">
        <EmptyPlate title="Reading the chart…">Your bible is loading from this device.</EmptyPlate>
      </div>
    );
  }
  if (!bible.workspaceId) {
    return (
      <div className="mm-page mm-selector-pad">
        <SeatHeader eyebrow={copy.eyebrow} title={copy.title} />
        <EmptyPlate title="Name your workspace first">
          <Link className="mm-link" href="/dashboard">Go to the chart desk</Link> — name your world, then this seat is yours.
        </EmptyPlate>
      </div>
    );
  }

  const counts = {
    entries: bible.entries.length,
    events: bible.events.length,
    heroes: bible.characters.length,
    places: bible.places.length,
  };
  const finished = bible.characters.filter((c) => c.finished).length;

  return (
    <div className="mm-page mm-selector-pad">
      <SeatHeader eyebrow={copy.eyebrow} title={copy.title}>{copy.lede}</SeatHeader>
      <div className="mm-plate mm-ruled">
        <ChartStage counts={counts} plate={`${copy.title} — ${bible.workspace?.name ?? "Workspace"}`} />
        <StatColumns stats={[
          ["Entries", String(counts.entries)],
          ["Heroes", `${counts.heroes} (${finished} finished)`],
          ["Events", String(counts.events)],
          ["Powers", String(bible.powers.length)],
          ["Places", String(counts.places)],
          ["Pool", `${bible.pool} PTS`],
        ]} />
      </div>
      <nav className="mm-plate" aria-label={`${copy.title} plates`}>
        <PlateLabel folio="Plates">Enter the seat</PlateLabel>
        <div className="mm-actions">
          {copy.links.map(([label, href]) => (
            <Link key={href} href={href} className="mm-link" style={{ fontFamily: "var(--mey-font-label)", letterSpacing: ".12em", textTransform: "uppercase", fontSize: ".8rem" }}>
              {label} →
            </Link>
          ))}
        </div>
        {seat === "hero" && bible.characters.length ? (
          <p className="mm-muted" style={{ marginBottom: 0 }}>
            On the bench: {bible.characters.slice(0, 4).map((c) => bible.entryById.get(c.entry_id)?.title).filter(Boolean).join(" · ")}
          </p>
        ) : null}
      </nav>
    </div>
  );
}
