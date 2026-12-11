import type { ReactNode } from "react";
import { MeyTheme } from "@meymatrix/ui";

/** Pilot site "halo" — MeyHalo's lantern pack, served by the showcase server. */
export default function HaloSiteLayout({ children }: { children: ReactNode }) {
  return <MeyTheme theme="lantern">{children}</MeyTheme>;
}
