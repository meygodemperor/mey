import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import SeatWordPage from "@/components/skills/SeatWordPage";

export const metadata: Metadata = {
  title: "Skills",
  description: "A word of the Skills mandala — the earth seat of MeyAvatar.",
  alternates: { canonical: "/evolve/skills" },
  robots: { index: false, follow: true },
};

/** One word of the Skills mandala, by slug — the generic depth-two page. */
export default async function SeatWordSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <>
      <MeyPageChrome />
      <SeatWordPage slug={slug} />
    </>
  );
}
