import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sacrifice Stronghold — Map Board",
  description:
    "The 42x48cm black-and-white stronghold board: Sun over 1 Nagenoeg plus the 11 closest churches, tiled 6xA4 for cut-and-paste.",
};

export default function SacrificeStrongholdLayout({ children }: { children: React.ReactNode }) {
  return children;
}
