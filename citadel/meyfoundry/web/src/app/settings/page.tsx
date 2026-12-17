import Link from "next/link";
import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { myProfile } from "@/lib/session";
import { DEMO_SEATS } from "@/lib/demo-seats";
import FoundryAccountBar from "@/components/FoundryAccountBar";

export const metadata: Metadata = {
  title: "Settings",
  description: "Your MeyFoundry seat: account, role, and the Forge/Blueprint mode switch.",
  alternates: { canonical: "/settings" },
};

export default async function SettingsPage() {
  const profile = await myProfile();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 pb-14 pt-20 sm:pt-40">
      <MeyPageHeader
        eye="abyss"
        kicker="abyss · your seat"
        title="Settings"
        description={
          <p>
            Account and mode controls live here — and in the footer on every page — never in the
            axial nav row, which carries eyes only.
          </p>
        }
      />

      <MeyCard className="p-6">
        <h2 className="font-heading text-xl font-semibold">Seat</h2>
        {profile ? (
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <p>
              Signed in as <strong>{profile.display_name}</strong>{" "}
              <span className="font-mono text-xs uppercase tracking-wider" style={{ color: "var(--mey-accent)" }}>
                {profile.role}
              </span>
            </p>
            <p style={{ color: "var(--mey-text-muted)" }}>
              {profile.role === "forgemaster"
                ? "You run the floor: reserve materials, advance orders, receive lots."
                : "You commission builds and plan your loadout. The forgemaster runs the status machine."}
            </p>
            <p style={{ color: "var(--mey-text-muted)" }}>{profile.bio}</p>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <p style={{ color: "var(--mey-text-muted)" }}>
              You are browsing signed-out. The catalogue and the 3D forge are public; the workshop,
              materials ledger and loadout planner need a seat.
            </p>
            <p>
              <Link href="/login" className="font-mono text-xs font-bold uppercase tracking-[0.14em] underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
                Sign in →
              </Link>
            </p>
          </div>
        )}
        <div className="mt-5">
          <FoundryAccountBar />
        </div>
      </MeyCard>

      <MeyCard className="p-6">
        <h2 className="font-heading text-xl font-semibold">Demo seats</h2>
        <div className="mt-3 flex flex-col gap-3 text-sm">
          {DEMO_SEATS.map((s) => (
            <div key={s.slug}>
              <p className="font-bold">{s.label}</p>
              <p style={{ color: "var(--mey-text-muted)" }}>{s.blurb}</p>
              <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>{s.email}</p>
            </div>
          ))}
          <p style={{ color: "var(--mey-text-muted)" }}>
            One-tap demo buttons live on the{" "}
            <Link href="/login" className="underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
              login page
            </Link>
            .
          </p>
        </div>
      </MeyCard>

      <MeyCard className="p-6">
        <h2 className="font-heading text-xl font-semibold">Install MeyFoundry</h2>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          MeyFoundry is an installable PWA: add it to your home screen and the workshop board keeps
          working offline — order advances queue on the device and flush when the forge is back in
          reach.
        </p>
      </MeyCard>
    </main>
  );
}
