import { MeyCultControl } from "@meycult/core";
import SiteShell from "@/components/SiteShell";

export default function PyramidPage() {
  return (
    <SiteShell cult="god">
      <MeyCultControl cultId="god" />
    </SiteShell>
  );
}
