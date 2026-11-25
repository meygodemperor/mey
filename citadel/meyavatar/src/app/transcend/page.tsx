import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import GatewayStage from "@/components/GatewayStage";

export const metadata: Metadata = {
  title: "Transcend",
  description: "Transcend — the sun seat of MeyAvatar.",
  alternates: { canonical: "/transcend" },
  robots: { index: false, follow: true },
};

/**
 * The sun seat's page — the app stage and nav, with nothing but the gateway
 * between them. It fills the viewport and never scrolls.
 */
export default function TranscendPage() {
  return (
    <>
      <MeyPageChrome fullBleed />
      <GatewayStage />
    </>
  );
}
