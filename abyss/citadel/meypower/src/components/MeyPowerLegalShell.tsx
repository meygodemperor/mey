"use client";

import type { ReactNode } from "react";
import { MeyShell, MeyWordmark } from "@meymatrix/ui";
import { CONTACT } from "@/lib/content";
import MeyPowerNav from "./MeyPowerNav";

export interface MeyPowerLegalShellProps {
  title: string;
  updated: string;
  tab?: string;
  children: ReactNode;
}

/** A calm, standalone frame for the privacy, terms and consent pages. */
export default function MeyPowerLegalShell({
  title,
  updated,
  tab = "Legal",
  children,
}: MeyPowerLegalShellProps) {
  return (
    <MeyShell
      element="lightning"
      nav={() => <MeyPowerNav />}
      footer={() => (
        <footer className="mpp-footer px-6 py-8">
          <div className="mx-auto flex max-w-[820px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <MeyWordmark element="lightning" mode="dark" className="text-lg" />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/50">
              <a href="/">The academy</a>
              <a href="/adults">Adults</a>
              <a href="/book">Book</a>
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
              <a href="/consent">Consent</a>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </div>
          </div>
          <p className="mx-auto mt-5 max-w-[820px] text-xs text-white/50">
            © 2026 <MeyWordmark element="lightning" mode="dark" className="text-xs" /> Academy · Bellville, Cape Town
          </p>
        </footer>
      )}
    >
      <div className="mx-auto max-w-[820px] px-6 py-14 sm:py-20">
        <span className="inline-block -rotate-[1.5deg] border-2 border-ink bg-primary px-[0.6rem] py-[0.22rem] font-mono text-[0.68rem] font-semibold tracking-[0.16em] text-ink uppercase shadow-[2px_2px_0_#0a0a0a]">{tab}</span>
        <h1 className="mpp-title-lg mt-4">{title}</h1>
        <p className="mpp-eyebrow mt-3">Last updated {updated}</p>
        <div className="legal-prose mt-8">{children}</div>
      </div>
    </MeyShell>
  );
}
