import { MeyButton, MeyPageHeader } from "@meymatrix/ui";

/** Pilot site home — second hostname, second theme, same server process. */
export default function DeltaPilotPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <MeyPageHeader
        kicker="Pilot site · delta.localhost"
        title="Same server, different site"
        description={
          <p>
            Reached via <code>delta.localhost</code>, themed with geist — while{" "}
            <code>halo.localhost</code> renders lantern through the identical dev process.
          </p>
        }
        actions={<MeyButton href="/">Back to the docs host</MeyButton>}
      />
    </main>
  );
}
