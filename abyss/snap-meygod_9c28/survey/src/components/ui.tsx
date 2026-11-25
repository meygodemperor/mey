"use client";

import { StoneButton } from "@meygod/core";

export function MapPin({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11z"
        stroke="var(--color-accent)"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="10" r="2.6" fill="var(--color-accent)" />
    </svg>
  );
}

export function StoneLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <StoneButton href={href}>{children}</StoneButton>;
}
