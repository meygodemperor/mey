"use client";

import { MeyUnveilCountdown } from "@meycult/core";
import SiteShell from "@/components/SiteShell";

export default function CountdownPage() {
  return (
    <SiteShell chrome={false}>
      <MeyUnveilCountdown />
    </SiteShell>
  );
}
