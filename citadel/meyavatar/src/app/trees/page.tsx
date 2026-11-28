import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TreesStage from "@/components/trees/TreesStage";

export const metadata: Metadata = {
  title: "Trees",
  description: "Trees — the tree seat of MeyAvatar. Skill trees, research trees, any tree.",
  alternates: { canonical: "/trees" },
  robots: { index: false, follow: true },
};

/** The tree seat — the tree forge: an app surface, not a page. */
export default function TreesPage() {
  return (
    <>
      {/* The editor owns the viewport box under the fixed nav: no page
          scroll, no footer clearance. */}
      <MeyPageChrome fullBleed />
      <div data-mey-editor-shell-page className="h-[calc(100dvh-8rem)] sm:h-[calc(100dvh-12rem)]">
        <TreesStage />
      </div>
    </>
  );
}
