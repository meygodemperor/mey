/**
 * Seat selector roots — ONLY the mandala at the top (MeyAvatar pattern):
 * SeatTabs (rendered by the page wrapper) owns the first screen with the
 * expanded sun mandala on a clean background. No chart backdrop, no
 * summary plate, no links here. The revolving chart lives on the
 * dashboard, where it belongs as a landing instrument, not a backdrop.
 * Loading / no-workspace states keep a minimal plate below the fold.
 */
"use client";

import Link from "next/link";
import { useBible } from "@/lib/use-bible";
import { EmptyPlate } from "@/components/Plate";
import type { SeatKey } from "@/components/seat/SeatTabs";

const TITLES: Record<SeatKey, string> = {
  hero: "Hero studio",
  academy: "Academy",
  call: "Call",
  syndicate: "Syndicate bible",
  haven: "Haven",
  council: "Council",
  sword: "Sword",
};

export default function SeatRoot({ seat }: { seat: SeatKey }) {
  const bible = useBible();
  const title = TITLES[seat];

  // Loading: no plate at all under the mandala — the stage alone while
  // mirrors prime (sub-second once cached; the mandala is the page).
  if (!bible.ready) return null;
  if (!bible.workspaceId) {
    return (
      <>
        <div aria-hidden="true" style={{ minHeight: "100dvh" }} />
        <div className="mm-page">
          <EmptyPlate title="Name your workspace first">
            <Link className="mm-link" href="/dashboard">Go to the chart desk</Link> — name your world, then this seat is yours.
          </EmptyPlate>
        </div>
      </>
    );
  }
  // Ready: Avatar pattern — a slim slug card rides at the top (below the
  // axial bar, above the stage), the expanded mandala below it on a clean
  // background. The full-height spacer keeps shell chrome (footer) below
  // the fold. No chart, no summary plate, no links.
  return (
    <>
      <div className="mm-slug" role="banner">
        <span className="mm-slug-eyebrow">{bible.workspace?.name ?? "Workspace"}</span>
        <span className="mm-slug-title">{title}</span>
      </div>
      <div aria-hidden="true" style={{ minHeight: "100dvh" }} />
      <h1 className="mm-sr-only">{title}</h1>
    </>
  );
}
