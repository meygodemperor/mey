import { MeyButton, MeyPageHeader } from "@meymatrix/ui";

/** Pilot site home — proves Host routing + per-site theme on one server. */
export default function HaloPilotPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <MeyPageHeader
        kicker="Pilot site · halo.localhost"
        title="One server, many sites"
        description={
          <p>
            You reached this page by hostname: the showcase dev server rewrote{" "}
            <code>halo.localhost</code> to this route group and themed it with the lantern pack —
            same process that serves the docs at the bare host.
          </p>
        }
        actions={<MeyButton href="/">Back to the docs host</MeyButton>}
      />
    </main>
  );
}
