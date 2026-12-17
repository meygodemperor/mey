import { MeyPageHeader } from "@meymatrix/ui";
import SeatTabs from "@/components/SeatTabs";
import JournalPanel from "@/components/JournalPanel";
import { getMyJournal } from "@/lib/server-data";

export const metadata = {
  title: "Journal — guest entries",
  description: "Your sanctuary journal, kept on this device first and synced to the house when signal returns.",
  alternates: { canonical: "/journal" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function JournalPage() {
  const entries = await getMyJournal();

  return (
    <section className={SECTION}>
      <SeatTabs />
      <MeyPageHeader
        align="left"
        kicker="💧 Water seat — Journal"
        title="Written quiet"
        description={
          <p>
            Your entries live on this device first — write with no signal in the rooms and they
            sync to the house when you are back in range. Only you can read them; the ledger
            sees that an entry exists, never what it says.
          </p>
        }
      />
      <div className="mt-10 max-w-3xl">
        <JournalPanel entries={entries} />
      </div>
    </section>
  );
}
