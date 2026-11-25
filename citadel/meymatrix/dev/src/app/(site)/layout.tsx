import { DevShell } from "@/components/dev-shell";

/** The docs / explorer site chrome: axial nav + sidebar grid. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <DevShell>{children}</DevShell>;
}
