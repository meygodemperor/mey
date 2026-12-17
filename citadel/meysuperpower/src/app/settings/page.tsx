import type { Metadata } from "next";
import { MeyCard } from "@meymatrix/ui";
import { requireSeat, loadLearnerState } from "@/lib/server-data";
import { rankTierFor } from "@/lib/ranks";
import ModeSwitcher from "@/components/ModeSwitcher";
import SignOutButton from "@/components/SignOutButton";
import SyncStatus from "@/components/SyncStatus";

export const metadata: Metadata = {
  title: "Settings",
  description: "Account, light mode, install and offline sync for your MeySuperpower seat.",
  robots: { index: false, follow: true },
};

export default async function SettingsPage() {
  const { client, user, profile } = await requireSeat();
  const state = await loadLearnerState(client, user.id);
  const summary = state.summary;
  const tier = rankTierFor(summary?.lessons_done ?? 0, summary?.courses_done ?? 0);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-10 pb-10 sm:px-6 sm:pt-36">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          Settings · your seat
        </p>
        <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "clamp(1.8rem,5vw,2.6rem)", lineHeight: 1.05, margin: 0 }}>
          {profile.display_name}
        </h1>
        <p style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          {profile.role} · rank {tier.label} · {summary?.xp ?? 0} XP · {summary?.lessons_done ?? 0} lessons done
        </p>
      </header>

      <MeyCard>
        <div className="flex flex-col gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.25rem", margin: 0 }}>Hall light</h2>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Night hall (dark) or day paper (light). The axial nav stays eyes-only — mode lives here
            and in the footer account bar.
          </p>
          <ModeSwitcher />
        </div>
      </MeyCard>

      <MeyCard>
        <div className="flex flex-col gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.25rem", margin: 0 }}>Offline &amp; sync</h2>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Lessons you open are mirrored in IndexedDB. Attempts made offline queue with a client id
            and sync exactly once — install the app from the prompt at the top of the screen to train
            anywhere.
          </p>
          <SyncStatus />
        </div>
      </MeyCard>

      <MeyCard>
        <div className="flex flex-col items-start gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.25rem", margin: 0 }}>Account</h2>
          <p className="m-0 font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {user.email ?? profile.display_name}
          </p>
          <SignOutButton />
        </div>
      </MeyCard>
    </main>
  );
}
