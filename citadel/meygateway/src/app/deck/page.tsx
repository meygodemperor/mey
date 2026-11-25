import type { Metadata } from "next";
import DeckShell from "@/components/deck/DeckShell";

export const metadata: Metadata = {
  title: "Pitch deck",
  description:
    "Seventeen slides: the fund, the twelve, the battle station, and the community. MeyGateway — one body, twelve eyes.",
  alternates: { canonical: "/deck" },
  robots: { index: false, follow: true },
};

export default function DeckPage() {
  return <DeckShell />;
}
