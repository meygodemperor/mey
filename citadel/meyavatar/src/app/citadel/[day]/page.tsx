import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MeyFABSection, MeyPageChrome } from "@meymatrix/ui";
import CitadelDayStage from "@/components/citadel/CitadelDayStage";
import { meyDayLabel, meyDayValid } from "@/lib/citadel";

interface DayPageProps {
  params: Promise<{ day: string }>;
}

export async function generateMetadata({ params }: DayPageProps): Promise<Metadata> {
  const { day } = await params;
  return {
    title: meyDayValid(day) ? `Citadel — ${meyDayLabel(day)}` : "Citadel",
    description: "A finished day on the Transcend board, read-only.",
    alternates: { canonical: "/citadel/history" },
    robots: { index: false, follow: true },
  };
}

/** One day's finished board — the Transcend layout, read-only. */
export default async function CitadelDayPage({ params }: DayPageProps) {
  const { day } = await params;
  if (!meyDayValid(day)) notFound();
  return (
    <>
      <MeyPageChrome fullBleed fabs />
      <CitadelDayStage day={day} />
      <MeyFABSection
        element="sun"
        items={[{ id: "back", label: "Back", icon: "arrowLeft", color: "sun", href: "/citadel/history" }]}
      />
    </>
  );
}
