/**
 * The Enlighten tab strip — journal and mandala shelves share one chrome.
 * Value follows the URL (the shelves are routes, not client state), so a
 * refresh or the back button always lands on the tab you left.
 */
"use client";

import { usePathname, useRouter } from "next/navigation";
import { MeyTabLabel, MeyTabs, MeyTabsList, MeyTabsTrigger } from "@meymatrix/ui";
import GameIcon from "@/components/dev/manifesting/GameIcon";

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
      <MeyTabsList className="max-w-full">
        <MeyTabsTrigger value="journal" aria-label="Journal" title="Journal">
          <MeyTabLabel value="journal" icon={<GameIcon name="file" size={15} />} label="Journal" />
        </MeyTabsTrigger>
        <MeyTabsTrigger value="mandala" aria-label="Mandala" title="Mandala">
          <MeyTabLabel value="mandala" icon={<GameIcon name="star" size={15} />} label="Mandala" />
        </MeyTabsTrigger>
      </MeyTabsList>
    </MeyTabs>
  );
}
