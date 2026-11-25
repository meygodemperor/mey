"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MeyShrineNav,
  type MeyNavLinkProps,
  type MeyShrineSigil,
} from "@meygod/core";
import { useMeyAuth } from "@meygod/auth/context";
import { useMeyAuthGate } from "@meygod/auth/gate";

/** Next link adapted to core's framework-free link contract. */
function AppLink({ href, className, children }: MeyNavLinkProps) {
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

const NAV_LEFT: MeyShrineSigil[] = [
  { href: "/#abyss", label: "Citadel", brand: "vanguard", title: "The Citadel — MeyVanguard" },
  { href: "/trials", label: "Trials", brand: "foundry", title: "Trials — MeyFoundry" },
  { href: "/#fire", label: "Challenge", brand: "cult", title: "Challenge — MeyCult" },
];

const NAV_RIGHT: MeyShrineSigil[] = [
  { href: "/#water", label: "Saga", brand: "hero", title: "Saga — MeyHero" },
  { href: "/#air", label: "Meditation", brand: "buddy", title: "Meditation — MeyBuddy" },
  { href: "/#sky", label: "Transcend", brand: "empire", title: "Transcend — MeyEmpire" },
];

const NAV_CENTER: MeyShrineSigil = {
  href: "/",
  label: "Ascension",
  brand: "god",
  title: "MeyGod",
};

/** The shared shrine nav for every trials route. */
export function TrialsNav() {
  return (
    <>
      <MeyShrineNav
        left={NAV_LEFT}
        right={NAV_RIGHT}
        center={NAV_CENTER}
        brand="meygod"
        motion="auto"
        LinkComponent={AppLink}
      />
      <TrialsAuthChip />
    </>
  );
}

/**
 * The floating identity chip — one Mey login across every enterprise. Signed
 * out it opens the shared auth dialog; signed in it shows the hero and lets
 * them leave the citadel. Sits top-right (below the shrine nav on desktop,
 * which is docked to the bottom on mobile).
 */
function TrialsAuthChip() {
  const { user, loading, signOut } = useMeyAuth();
  const { openAuth } = useMeyAuthGate();
  const router = useRouter();

  if (loading) return null;

  return (
    <div className="fixed right-3 top-3 z-[60] flex items-center gap-2 sm:right-5 sm:top-28">
      {user ? (
        <>
          <span className="hidden max-w-[10rem] truncate font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-text-muted)] sm:block">
            {user.displayName ?? user.email ?? "Hero"}
          </span>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.refresh();
            }}
            className="choice-btn"
          >
            Sign out
          </button>
        </>
      ) : (
        <button type="button" onClick={openAuth} className="choice-btn">
          Sign in
        </button>
      )}
    </div>
  );
}

export function TrialsFooter() {
  return (
    <footer className="relative z-10 border-t-2 border-[#1a0b0b] bg-white/80 px-6 py-12 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
        Die to the old self. Devote yourself. Become.
      </p>
      <p className="mt-6 text-xs text-[var(--color-caption)]">
        © 2026 MeyGod — the religion of superheroes.
      </p>
    </footer>
  );
}
