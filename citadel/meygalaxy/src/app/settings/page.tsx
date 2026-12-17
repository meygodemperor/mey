import type { Metadata } from "next";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import ModeSwitcher from "@/components/ModeSwitcher";
import SignOutButton from "@/components/SignOutButton";
import { GalaxySeatMandalaTabs } from "@/components/seat/SeatMandalaTabs";
import { requireSeat } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Settings",
  description: "MeyGalaxy seat settings — profile, display mode, install and sign-out.",
};

export default async function SettingsPage() {
  const { user, profile } = await requireSeat();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-[8.5rem]">
      <GalaxySeatMandalaTabs />
      <MeyPageHeader
        kicker="Sky seat — settings"
        title="Settings"
        description={
          <p>
            Your seat, your mode, your sign-out. The axial eye row stays eyes-only by law — account
            and mode controls live here and in the footer bar on every page.
          </p>
        }
      />
      <MeyCard>
        <h2 className="m-0 text-lg font-bold">Seat</h2>
        <dl className="mt-3 grid gap-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt style={{ color: "var(--mey-text-muted)" }}>Name</dt>
            <dd className="m-0 font-semibold">{profile.display_name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt style={{ color: "var(--mey-text-muted)" }}>Email</dt>
            <dd className="m-0 font-mono text-xs">{user.email}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt style={{ color: "var(--mey-text-muted)" }}>Role</dt>
            <dd className="m-0">
              <MeyTag variant={profile.role === "researcher" ? "default" : "secondary"}>{profile.role}</MeyTag>
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          {profile.role === "researcher"
            ? "Researchers own parts, designs, missions and simulation ticks."
            : "Reviewers read the library and research log, and write review entries; designs and ticks belong to their owner seat."}
        </p>
      </MeyCard>
      <MeyCard>
        <h2 className="m-0 text-lg font-bold">Display mode</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Deep field is the canonical probe plate; chart paper is the light reading.
        </p>
        <div className="mt-3">
          <ModeSwitcher />
        </div>
      </MeyCard>
      <MeyCard>
        <h2 className="m-0 text-lg font-bold">App</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          MeyGalaxy installs as a PWA — the install prompt anchors at the top of the screen, below
          the axial nav. Dossiers and designs mirror offline; edits queue and sync on reconnect.
        </p>
        <div className="mt-3">
          <SignOutButton />
        </div>
      </MeyCard>
    </main>
  );
}
