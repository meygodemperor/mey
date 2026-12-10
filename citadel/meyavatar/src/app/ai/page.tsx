import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import MeyAiStage from "@/components/ai/MeyAiStage";

export const metadata: Metadata = {
  title: "AI",
  description: "MeyAvatar AI — the in-app agent on the always-on primary.",
  alternates: { canonical: "/ai" },
  robots: { index: false, follow: true },
};

/**
 * The AI page — reached by tapping the enthroned sun again while on
 * `/transcend`. Every session lives on the primary OpenCode instance;
 * this page only ever talks to `/api/ai/*`.
 */
export default function AiPage() {
  return (
    <>
      <MeyPageChrome fabs />
      <MeyAiStage />
    </>
  );
}
