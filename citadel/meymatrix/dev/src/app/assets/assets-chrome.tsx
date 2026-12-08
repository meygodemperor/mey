"use client";

import { useState, type ReactNode } from "react";
import { MeyProvider, type MeyElement } from "@meymatrix/ui";
import { MeyModeProvider } from "@meymatrix/ui/brand";
import { MeyAxialNav } from "@meymatrix/ui/nav";
import { DevElementProvider } from "@/components/dev-element";

/**
 * Asset pages keep the top axial nav (element voice picker) but lose the
 * sidebar grid — that lives on the docs site only. Owns its element state
 * like DevShell does, so each asset previews in the selected voice.
 */
export function AssetsChrome({ children }: { children: ReactNode }) {
  const [element, setElement] = useState<MeyElement>("shadow");
  return (
    <MeyProvider element={element}>
      <MeyModeProvider>
        <DevElementProvider>
          <MeyAxialNav origin="lightning" value={element} onChange={setElement} />
          {children}
        </DevElementProvider>
      </MeyModeProvider>
    </MeyProvider>
  );
}
