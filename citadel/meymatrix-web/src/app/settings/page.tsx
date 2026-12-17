import { MeyCard } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { requireSeat } from "@/lib/server-data";
import { Eyebrow } from "@/components/BoardBits";
import ModeSwitcher from "@/components/ModeSwitcher";
import SignOutButton from "@/components/SignOutButton";
import { DEMO_PASSWORD, DEMO_SEATS } from "@/lib/demo-seats";

export const metadata = { title: "Settings — MeyMatrix" };

export default async function SettingsPage() {
  const client = await createServerSupabaseClient();
  const { user, profile } = await requireSeat();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-12">
      <section>
        <Eyebrow>Settings · account &amp; display</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Settings</h1>
      </section>

      <MeyCard className="grid gap-3 p-6">
        <h2 className="font-heading text-xl font-bold uppercase">Account</h2>
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Signed in as <strong style={{ color: "var(--mey-text)" }}>{profile.display_name}</strong>{" "}
          ({user.email}) — role {profile.role}. One Mey account across every Mey app; your
          sessions, imports and assessments stay yours (RLS owner-scoped).
        </p>
        <SignOutButton />
      </MeyCard>

      <MeyCard className="grid gap-3 p-6">
        <h2 className="font-heading text-xl font-bold uppercase">Display mode</h2>
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Observatory dark is canonical; light paper is the daylight range. The switcher lives
          here and in the footer — never in the eye row.
        </p>
        <ModeSwitcher />
      </MeyCard>

      <MeyCard className="grid gap-2 p-6">
        <h2 className="font-heading text-xl font-bold uppercase">Demo seats</h2>
        {DEMO_SEATS.map((s) => (
          <p key={s.slug} className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            <strong style={{ color: "var(--mey-text)" }}>{s.label}</strong> — {s.email} · shared
            password <span className="font-mono">{DEMO_PASSWORD}</span>
          </p>
        ))}
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Install MeyMatrix from your browser menu to run the range board offline — manual
          session logs queue on-device and sync when you are back.
        </p>
      </MeyCard>
    </div>
  );
}
