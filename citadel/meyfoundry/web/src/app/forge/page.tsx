import { MeyPageHeader } from "@meymatrix/ui";
import FoundryStage from "@/components/foundry/FoundryStage";

/**
 * The Forge — the costume creator (earth seat). Selector panel and the
 * agentic studio mount beside the viewport in later phases.
 */
export default function ForgePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 pt-40 pb-10">
      <MeyPageHeader
        kicker="earth · haven"
        title="The Forge"
        description={
          <p>
            Your hero, forged piece by piece. Pick a base body below — the
            costume selector and the agent studio land right here.
          </p>
        }
      />
      <FoundryStage />
    </main>
  );
}
