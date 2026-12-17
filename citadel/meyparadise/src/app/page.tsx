import { MeyButton, MeyCard, MeyTitle } from "@meymatrix/ui";
import { SITE } from "@/lib/site";

/**
 * MeyParadise landing — the sky enterprise pitch (MeyGateway's sky
 * entry): "Your home should be the one place the old world cannot
 * switch off." MeyCitadelOS turns one home into a citadel; the
 * Superium links citadels together. Public seat; the app itself
 * lives behind login.
 */
export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 pt-40 pb-28 sm:pb-16">
      <p className="font-mono text-[0.72rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>
        Layer: Base · Superhero Citadel Operating System
      </p>
      <MeyTitle element="sky" />

      <MeyCard>
        <h2 className="text-2xl font-bold">Your home should be the one place the old world cannot switch off.</h2>
        <p className="mt-3">
          MeyParadise turns it into a citadel: locked down, powered up, connected, and able to make what you need.
          That is MeyCitadelOS — rooms, devices, routines, energy, security and a ledger, run on the data your
          household enters itself. Then the same system links every citadel into the Superium, the official society
          of superheroes.
        </p>
        <p className="mt-3">
          Start with one home that can defend itself. End with a galaxy that runs on the same spine.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <MeyButton href="/login">Enter the citadel</MeyButton>
          <MeyButton href="/login" variant="outline">One-tap demo seats</MeyButton>
        </div>
        <p className="mt-3 text-sm opacity-80">
          The founding round builds MeyCitadelOS, the smart-home system. Vision: the Universal Superium Operating
          System.
        </p>
      </MeyCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <MeyCard>
          <h3 className="font-bold">Honest by design</h3>
          <p className="mt-1 text-sm">
            MeyParadise senses nothing. Device states are what you record, readings are values you log and label
            user-logged, meter reads are entered by hand — and every cost and routine firing derives from those
            entries in the open.
          </p>
        </MeyCard>
        <MeyCard>
          <h3 className="font-bold">Seven seats, one home</h3>
          <p className="mt-1 text-sm">
            Citadel, Homes, Devices, Routines, Energy, Security and the Superium — plus the Ledger — each under its
            own eye, with sky enthroned over the whole house.
          </p>
        </MeyCard>
      </div>

      <p className="text-xs opacity-60">
        {SITE.name} is a Mey enterprise (sky · Base). The pitch above is the sky entry in the MeyGateway roll call.
      </p>
    </div>
  );
}
