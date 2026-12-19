import { Eyebrow } from "@/components/BoardBits";
import { FleetDashboard, type FleetState } from "@/components/FleetDashboard";

export const metadata = { title: "Fleet — MeyMatrix" };
export const dynamic = "force-dynamic";

/** Wake-daemon state, proxied by nginx at dev.meyempire.com/fleet-state. */
async function loadState(): Promise<FleetState | null> {
  try {
    const res = await fetch("https://dev.meyempire.com/fleet-state", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as FleetState;
  } catch {
    return null;
  }
}

/** Sky seat: the dev-fleet management board. */
export default async function FleetPage() {
  const state = await loadState();
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <section>
        <Eyebrow>Sky seat · fleet</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">The dev fleet</h1>
        <p className="mt-3 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Every Mey dev app behind <strong>dev.&lt;app&gt;.meyempire.com</strong> — where it lives,
          when it was last touched, and whether the fleet is waking it right now. Cold apps start
          on first visit; Wake starts one from here instead.
        </p>
      </section>
      <FleetDashboard initial={state} />
    </div>
  );
}
