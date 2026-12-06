/**
 * Dev manifest stage — Active / All / Complete tabs of manifestation cards.
 * Isolated localStorage store; the bench starts empty with an on-demand
 * sample loader so iteration stays fast.
 */
"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MeyActionButton, MeySkeletonText, MeyTabs, MeyTabsContent, MeyTabsList, MeyTabsTrigger } from "@meymatrix/ui";
import {
  byRecentlyWorked,
  loadSampleBench,
  manifestIsActive,
  resetDevManifests,
  useMeyDevManifests,
} from "@/lib/dev/manifest";
import ManifestCard from "./ManifestCard";

type Tab = "active" | "all" | "complete";

const TABS: Array<{ value: Tab; label: string; empty: string }> = [
  { value: "active", label: "Active", empty: "Nothing on the bench — forge a manifestation." },
  { value: "all", label: "All", empty: "The bench is clear — nothing is being brought into existence yet." },
  { value: "complete", label: "Complete", empty: "Nothing manifested yet — the work is waiting." },
];

function initialTab(searchParams: URLSearchParams): Tab {
  const tab = searchParams.get("tab");
  return TABS.some((t) => t.value === tab) ? (tab as Tab) : "active";
}

export default function ManifestStage() {
  const searchParams = useSearchParams();
  const rows = useMeyDevManifests();
  const [tab, setTab] = useState<Tab>(() => initialTab(searchParams));

  const { active, all, complete } = useMemo(() => {
    if (!rows) return { active: null, all: null, complete: null } as const;
    const nonComplete = rows.filter((row) => row.status !== "complete").sort(byRecentlyWorked);
    return {
      active: nonComplete.filter(manifestIsActive),
      all: nonComplete,
      complete: rows
        .filter((row) => row.status === "complete")
        .sort((a, b) => (b.declaredDay ?? "").localeCompare(a.declaredDay ?? "")),
    } as const;
  }, [rows]);

  if (rows === null) {
    return (
      <section className="av-section-tight">
        <div className="av-container grid gap-4" aria-label="Opening bench">
          <MeySkeletonText element="sun" lines={5} />
        </div>
      </section>
    );
  }

  const tabRows: Record<Tab, typeof rows> = { active: active ?? [], all: all ?? [], complete: complete ?? [] };

  return (
    <section className="av-section-tight">
      <div className="av-container grid gap-6">
        <MeyTabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <MeyTabsList>
            {TABS.map((t) => (
              <MeyTabsTrigger key={t.value} value={t.value}>
                {t.label} ({tabRows[t.value].length})
              </MeyTabsTrigger>
            ))}
          </MeyTabsList>
          {TABS.map((t) => (
            <MeyTabsContent key={t.value} value={t.value} className="grid gap-4">
              {tabRows[t.value].length === 0 ? (
                <div className="grid gap-3">
                  <p className="av-body">{t.empty}</p>
                  {t.value === "active" && (
                    <div className="flex flex-wrap gap-2">
                      <MeyActionButton
                        element="sun"
                        color="water"
                        icon="plus"
                        label="Load sample bench"
                        text="Load sample bench"
                        onClick={() => loadSampleBench()}
                      />
                      <MeyActionButton
                        element="sun"
                        color="cross"
                        icon="x"
                        label="Clear bench"
                        text="Clear bench"
                        onClick={() => {
                          if (window.confirm("Clear the whole dev bench?")) resetDevManifests();
                        }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                tabRows[t.value].map((row) => <ManifestCard key={row.id} row={row} />)
              )}
            </MeyTabsContent>
          ))}
        </MeyTabs>
      </div>
    </section>
  );
}
