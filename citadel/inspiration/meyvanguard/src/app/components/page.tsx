"use client";

import type { CSSProperties } from "react";
import { MeyShell, listBrands } from "@meygod/core";
import { MeyExplorer } from "@meygod/ui/explorer";
import { MEYVANGUARD_CONFIG } from "@meyvanguard/core";
import MeyVanguardNav from "@/components/MeyVanguardNav";
import MeyVanguardFooter from "@/components/MeyVanguardFooter";

/**
 * Component Explorer — every Mey primitive with live examples, props, and its
 * look across all registered brands. Hosted here (and reusable in any app).
 */
export default function ComponentsPage() {
  const brands = listBrands();
  const brandVars: Record<string, CSSProperties> = {};
  for (const b of brands) brandVars[b.name] = b.cssVars as CSSProperties;

  return (
    <MeyShell
      config={MEYVANGUARD_CONFIG}
      nav={({ motion, brand }) => <MeyVanguardNav motion={motion} brand={brand} />}
      footer={() => <MeyVanguardFooter />}
      floatingCustomize={false}
      showCustomizeTab={false}
    >
      <div className="section">
        <h1 className="section-title">Component Explorer</h1>
        <p className="section-subtitle">
          Every Mey primitive, its props, and its look across all brands.
        </p>
        <MeyExplorer brands={brands.map((b) => b.name)} brandVars={brandVars} />
      </div>
    </MeyShell>
  );
}
