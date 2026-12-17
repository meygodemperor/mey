import type { Metadata } from "next";
import { CommunitySection } from "@/components/landing/CommunitySection";

export const metadata: Metadata = {
  title: "Community",
  description:
    "Become a member of the Superhero Revolution — the MeyGateway Discord, r/MeyGateway, and the road into funding.",
  alternates: { canonical: "/community" },
};

/** Community — Discord, Reddit, and the doors into the fund. */
export default function CommunityPage() {
  return <CommunitySection />;
}
