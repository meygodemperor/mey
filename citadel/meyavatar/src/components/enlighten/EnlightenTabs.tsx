/**
 * The Enlighten tab strip — journal and mandala shelves share one chrome.
 * Value follows the URL (the shelves are routes, not client state), so a
 * refresh or the back button always lands on the tab you left.
 */
"use client";

import { usePathname, useRouter } from "next/navigation";
import { MeyTabs, MeyTabsList, MeyTabsTrigger } from "@meymatrix/ui";

export default function EnlightenTabs() {
  const router = useRouter();
  const pathname = usePathname() ?? "/enlighten";
  const value = pathname.startsWith("/enlighten/mandala") ? "mandala" : "journal";
  return (
    <MeyTabs
      element="sun"
      value={value}
      onValueChange={(next) => router.push(next === "mandala" ? "/enlighten/mandala" : "/enlighten")}
      aria-label="Enlighten shelves"
      className="justify-self-center"
    >
      <MeyTabsList>
        <MeyTabsTrigger value="journal">Journal</MeyTabsTrigger>
        <MeyTabsTrigger value="mandala">Mandala</MeyTabsTrigger>
      </MeyTabsList>
    </MeyTabs>
  );
}
