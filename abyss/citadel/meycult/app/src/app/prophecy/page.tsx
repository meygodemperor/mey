import { MeyCultControl } from "@meycult/core";
import SiteShell from "@/components/SiteShell";

export default function ProphecyPage() {
  return (
    <SiteShell cult="way">
      <MeyCultControl cultId="way" />
    </SiteShell>
  );
}
