"use client";

import { usePathname } from "next/navigation";
import { FestivalNav } from "@meygod/core";

/** Thin client wrapper — feeds the current path to the core nav. */
export default function FestivalNavMount() {
  const pathname = usePathname();
  return <FestivalNav currentPath={pathname} />;
}
