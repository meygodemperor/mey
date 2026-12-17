import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";

/**
 * The site app shell — mounted once for every public page. The pitch
 * deck (/deck) deliberately sits outside this group: it runs its own
 * full-bleed shell with no axial nav.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
