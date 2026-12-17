import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import DesignStudio from "@/components/DesignStudio";
import { GalaxySeatMandalaTabs } from "@/components/seat/SeatMandalaTabs";
import { loadDesigns, loadDesignParts, loadParts, requireSeat } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Probe design studio",
  description: "MeyGalaxy probe design studio — user-built parts catalogue, design revisions, derived mass/power/compute budgets.",
};

export default async function ProbesPage({
  searchParams,
}: {
  searchParams: Promise<{ design?: string }>;
}) {
  const { client, profile } = await requireSeat();
  const [designs, parts, composition] = await Promise.all([
    loadDesigns(client),
    loadParts(client),
    loadDesignParts(client),
  ]);
  const { design } = await searchParams;
  const selected =
    designs.find((d) => d.id === design) ??
    [...designs].sort((a, b) => b.revision - a.revision)[0] ??
    null;

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-[8.5rem]">
      <GalaxySeatMandalaTabs />
      <MeyPageHeader
        kicker="Cross seat — probe design studio"
        title="Probe design studio"
        description={
          <p>
            Von Neumann probe sketches built from your own parts catalogue. Mass, power, compute and
            cost budgets are <strong>derived</strong> from the composition at every edit — never typed.
            Revisions copy the composition; quantities save at once, or queue offline in the outbox.
            {profile.role === "reviewer"
              ? " You are signed in as reviewer: designs you create are your own; the researcher's Seedling-1 stays theirs."
              : ""}
          </p>
        }
      />
      <DesignStudio designs={designs} parts={parts} composition={composition} selectedId={selected?.id ?? null} />
    </main>
  );
}
