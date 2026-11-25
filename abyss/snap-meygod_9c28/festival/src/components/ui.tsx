"use client";

import { StoneButton } from "@meygod/core";

export function StoneLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <StoneButton href={href}>{children}</StoneButton>;
}
