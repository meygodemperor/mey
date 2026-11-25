import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TrialsView from "@/components/TrialsView";
import { SLUG_SLOTS, SLOT_SLUGS } from "@/lib/trials/mandala-geometry";

export function generateStaticParams() {
  return Object.values(SLOT_SLUGS).map((rite) => ({ rite }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ rite: string }>;
}): Promise<Metadata> {
  const { rite } = await params;
  const slot = SLUG_SLOTS[rite];
  if (!slot) return { title: "Trials — MeyGOD" };
  const label = slot === "sun" ? "Power" : rite[0].toUpperCase() + rite.slice(1);
  return { title: `${label} — Trials — MeyGOD` };
}

export default async function RitePage({
  params,
}: {
  params: Promise<{ rite: string }>;
}) {
  const { rite } = await params;
  const slot = SLUG_SLOTS[rite];
  if (!slot) notFound();
  return <TrialsView focus={slot} />;
}
