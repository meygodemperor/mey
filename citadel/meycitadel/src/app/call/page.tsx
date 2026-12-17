import { MeyPageHeader } from "@meymatrix/ui";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import SeatTabs from "@/components/SeatTabs";
import CallPanel from "@/components/CallPanel";
import { myProfile } from "@/lib/session";
import { getAnnouncements, getSanctuary } from "@/lib/server-data";

export const metadata = {
  title: "Call — house announcements",
  description: "Guest communications from the keeper: silence hours, walks, kitchen times and house notices.",
  alternates: { canonical: "/call" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function CallPage() {
  const [me, announcements, sanctuary] = await Promise.all([
    myProfile(),
    getAnnouncements(),
    getSanctuary(),
  ]);

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meycitadel_announcements"]} />
      <SeatTabs />
      <MeyPageHeader
        align="left"
        kicker="💨 Air seat — Call"
        title="The call from the house"
        description={
          <p>
            You cannot hear the call while every notification is screaming your name — so here it
            arrives once, plainly, from the keeper. Everything the house needs you to know is on
            this board and nowhere louder.
          </p>
        }
      />
      <div className="mt-10 max-w-3xl">
        <CallPanel
          announcements={announcements}
          isKeeper={me?.kind === "keeper"}
          sanctuaryId={sanctuary?.id ?? ""}
        />
      </div>
    </section>
  );
}
