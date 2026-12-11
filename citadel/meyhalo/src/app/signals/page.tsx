import { MeyPageHeader } from "@meymatrix/ui";
import SignalsBoard from "@/components/SignalsBoard";

export const metadata = { title: "Signals" };

export default function SignalsPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 pb-20">
      <MeyPageHeader
        kicker="Air · Signals"
        title="Signal windows, signed by hand."
        description="The week's windows when the coast speaks: dawn watches, morning flags, the midday proof, dusk lighting, and the Nightly Muster at 21:00. Find a gap in the roster and sign yourself onto it — the keeper will be glad of the hands."
      />
      <SignalsBoard />
    </div>
  );
}
