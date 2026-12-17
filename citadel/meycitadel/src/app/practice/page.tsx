import { MeyPageHeader } from "@meymatrix/ui";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import SeatTabs from "@/components/SeatTabs";
import PracticePanel from "@/components/PracticePanel";
import { getMyEnrolments, getProgrammes } from "@/lib/server-data";

export const metadata = {
  title: "Practice — superhero spiritual training",
  description: "Daily practice schedules per programme track: dawn sits, silence hours, mountain walks and superhero spiritual training, tracked per guest.",
  alternates: { canonical: "/practice" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function PracticePage() {
  const [programmes, enrolments] = await Promise.all([getProgrammes(), getMyEnrolments()]);

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meycitadel_practice_completions", "meycitadel_enrolments"]} />
      <SeatTabs />
      <MeyPageHeader
        align="left"
        kicker="🔥 Fire seat — Practice"
        title="The daily work"
        description={
          <p>
            Superhero spiritual training is the daily work of the house: dawn sit, silence hour,
            mountain walk, training, evening call, night sit. Tick each practice as you keep it —
            ticks are kept on this device first and sync to the house when signal returns.
          </p>
        }
      />
      <div className="mt-10">
        <PracticePanel programmes={programmes} enrolments={enrolments} />
      </div>
    </section>
  );
}
