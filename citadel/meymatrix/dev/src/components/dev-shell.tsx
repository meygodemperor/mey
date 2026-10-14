"use client";

import { useState, type ReactNode } from "react";
import { MeyProvider } from "@meymatrix/ui/provider";
import { MeyModeProvider } from "@meymatrix/ui/brand";
import { MeyAxialNav } from "@meymatrix/ui/nav";
import type { MeyElement } from "@meymatrix/ui";
import { Sidebar } from "@/components/sidebar";

/** Dev chrome runs under the selected element (default shadow) with the
 * lightning seating nav as its navbar — selection re-seats center AND
 * re-themes. */
export function DevShell({ children }: { children: ReactNode }) {
  const [element, setElement] = useState<MeyElement>("shadow");
  return (
    <MeyProvider element={element}>
      <MeyModeProvider>
        <MeyAxialNav origin="lightning" value={element} onChange={setElement} />
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 pb-24 sm:pb-8 lg:grid-cols-[240px_1fr]">
          <Sidebar />
          <main className="min-w-0">{children}</main>
        </div>
      </MeyModeProvider>
    </MeyProvider>
  );
}
