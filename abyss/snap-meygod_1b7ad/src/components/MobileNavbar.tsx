"use client";

import Link from "next/link";
import Sigil from "./Sigil";
import { HyperText } from "@/components/ui/hyper-text";

export default function MobileNavbar() {
  return (
    <div className="sm:hidden fixed z-50 top-3 w-[calc(100vw-1rem)] left-2 min-w-0">
      <div
        className="flex items-center justify-between rounded-2xl px-3 py-2.5 w-full"
        style={{
          background: "rgba(255,255,255,0.05)",
          backdropFilter: "blur(24px) saturate(160%)",
          WebkitBackdropFilter: "blur(24px) saturate(160%)",
          border: "1px solid rgba(255,6,6,0.12)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.06), 0 0 40px rgba(255,6,6,0.2)",
        }}
      >
        <Link href="/" className="flex items-center gap-2 flex-shrink-0">
          <Sigil size={18} />
          <div className="leading-none">
            <div className="text-sm font-bold tracking-wider leading-none">
              <span style={{ fontFamily: "var(--font-logo)", fontWeight: 700, color: "var(--color-text)" }}>Mey</span>
              <span style={{ fontFamily: "var(--font-god)", color: "var(--color-accent)", textShadow: "0 0 10px rgba(255,255,255,0.3)" }}>GOD</span>
            </div>
            <div className="text-[8px] uppercase tracking-widest text-text-muted flex items-center gap-0.5" style={{ fontFamily: "var(--font-body)" }}>
              <HyperText className="text-[8px] font-normal text-text-muted" duration={600}>ARISE</HyperText>
              <HyperText className="text-[8px] font-bold text-text normal-case" duration={600}>Mey</HyperText>
              <HyperText className="text-[8px] font-bold text-accent normal-case" duration={600}>Hero</HyperText>
            </div>
          </div>
        </Link>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link href="/meybible" className="text-[10px] font-medium uppercase tracking-wider text-text-muted hover:text-text whitespace-nowrap">
            MeyBible
          </Link>
          <Link href="/revelations" className="text-[10px] font-medium uppercase tracking-wider text-text-muted hover:text-text whitespace-nowrap">
            Revelations
          </Link>
          <Link href="/creed" className="text-[10px] font-medium uppercase tracking-wider text-text-muted hover:text-text whitespace-nowrap">
            Creed
          </Link>
        </div>
      </div>
    </div>
  );
}
