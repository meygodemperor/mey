"use client";

import { usePathname, useRouter } from "next/navigation";
import { MeyMandalaTabs, type MeyMandalaTab } from "@meymatrix/ui";

/**
 * Ops mandala seats (MeyAvatar routing rule, kit-default fixed card):
 * /dashboard is the selector page where the mandala opens; every other
 * seat shows only the minimized card below the axial nav, and a pick
 * routes to that seat's own page. Lightning origin seats the cross eye.
 */
const TABS: (MeyMandalaTab & { href: string })[] = [
  { value: "triage", element: "cross", label: "Triage", href: "/dashboard/triage" },
  { value: "gdacs", element: "lightning", label: "GDACS feed", href: "/dashboard/gdacs" },
  { value: "reviews", element: "tree", label: "Reviews", href: "/dashboard/reviews" },
];

export default function SeatTabs() {
  const router = useRouter();
  const pathname = usePathname() ?? "/dashboard";
  const isSelector = pathname === "/dashboard";
  const matched = TABS.find((t) => pathname === t.href || pathname.startsWith(`${t.href}/`));
  const value = matched?.value ?? "triage";

  return (
    <MeyMandalaTabs
      origin="lightning"
      label="Ops seats"
      tabs={TABS}
      value={value}
      open={isSelector}
      showCard={!isSelector}
      onValueChange={(next) => {
        const tab = TABS.find((t) => t.value === next);
        if (tab && tab.href !== pathname) router.push(tab.href);
      }}
      onOpenChange={(next) => {
        if (isSelector) {
          if (next) return;
          router.back();
          return;
        }
        if (next) router.push("/dashboard");
      }}
    />
  );
}
