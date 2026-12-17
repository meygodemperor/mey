import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SettingsForm from "@/components/SettingsForm";
import { getCurrentUser, getMyHero } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Settings — your seat",
  description: "Your Hero Card, avatar and seat. Impact is never typed in here — it mints from deeds.",
  alternates: { canonical: "/settings" },
  robots: { index: false, follow: true },
};

/** Settings/seats — guarded by proxy; creates the Hero Card on first visit. */
export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings");
  const hero = await getMyHero(user.id);
  return (
    <main className="mx-auto max-w-2xl px-4 pt-8 pb-16 sm:px-6">
      <header>
        <p className="m-0 font-mono text-[0.72rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-accent2)" }}>
          Settings · your seat
        </p>
        <h1 className="hx-headline m-0 mt-2 text-4xl" style={{ color: "var(--mey-text)" }}>
          {hero ? "Tune the Hero Card" : "Claim your Hero Card"}
        </h1>
        <p className="mt-2 leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          Your name, title and story live here. Your Impact Score never does — it is summed from
          the ledger every time someone loads the card.
        </p>
      </header>
      <div className="mt-8">
        <SettingsForm hero={hero} email={user.email ?? ""} />
      </div>
    </main>
  );
}
