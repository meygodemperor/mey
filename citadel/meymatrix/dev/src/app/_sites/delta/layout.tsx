import type { ReactNode } from "react";
import { MeyTheme } from "@meymatrix/ui";

/** Pilot site "delta" — geist pack, second hostname on the same server. */
export default function DeltaSiteLayout({ children }: { children: ReactNode }) {
  return <MeyTheme theme="geist">{children}</MeyTheme>;
}
