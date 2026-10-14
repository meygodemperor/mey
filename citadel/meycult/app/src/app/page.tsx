"use client";

import { useMeyAuth } from "@meygod/auth";
import { MeyCultLanding } from "@meycult/core";
import SiteShell from "@/components/SiteShell";

export default function HomePage() {
  const { user } = useMeyAuth();
  return (
    <SiteShell>
      <MeyCultLanding authed={!!user} />
    </SiteShell>
  );
}
