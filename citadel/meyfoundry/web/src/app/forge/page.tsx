import { MeyCard, MeyPageHeader } from "@meymatrix/ui";

/**
 * The Forge — the costume creator (earth seat). Phase 2 mounts the 3D
 * viewport here; phase 3 the selector panel; phase 4 the agentic studio.
 */
export default function ForgePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 pt-40 pb-10">
      <MeyPageHeader
        kicker="earth · haven"
        title="The Forge"
        description={
          <p>
            The costume creator lands here — pick a base body, dress it piece
            by piece, or brief the agent with a reference photo.
          </p>
        }
      />
      <MeyCard className="p-6">
        <p className="text-sm opacity-75">
          The anvil is being heated. The 3D viewport arrives next.
        </p>
      </MeyCard>
    </main>
  );
}
