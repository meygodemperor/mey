import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestingDetail from "@/components/dev/manifesting/ManifestingDetail";

export const metadata: Metadata = {
  title: "Dev — Manifestation",
  description: "One manifestation and its runs — isolated dev prototype.",
  alternates: { canonical: "/dev/manifest" },
  robots: { index: false, follow: false },
};

/** One manifesting as a workbench. */
export default async function DevCraftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container">
          <ManifestingDetail id={id} />
        </div>
      </section>
    </>
  );
}
