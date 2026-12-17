"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MeyShell, MeyWordmark } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { SITE } from "@/lib/site";
import ModeSwitcher from "./ModeSwitcher";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — study theme scope, mounted once in the root layout.
 * Nav is deliberately plain text links under the quill wordmark; the
 * cohort door appears only for mentors.
 */
const LINKS = [
  { href: "/", label: "Home" },
  { href: "/map", label: "Map" },
  { href: "/reviews", label: "Reviews" },
  { href: "/discussions", label: "Discussions" },
  { href: "/certificates", label: "Certificates" },
  { href: "/settings", label: "Settings" },
];

function NavLinks() {
  const pathname = usePathname() ?? "/";
  const [isMentor, setIsMentor] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      const client = getBrowserClient();
      const { data } = await client.auth.getUser();
      if (!data.user || !live) return;
      const { data: profile } = await client
        .from("meylearn_profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();
      if (live && profile?.role === "mentor") setIsMentor(true);
    })();
    return () => {
      live = false;
    };
  }, []);
  const links = isMentor ? [...LINKS, { href: "/cohort", label: "Cohort" }] : LINKS;
  return (
    <nav aria-label="MeyLearn" className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {links.map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className="text-sm font-semibold"
            style={{
              color: active ? "var(--mey-accent)" : "var(--mey-text)",
              textDecoration: active ? "underline" : "none",
              textUnderlineOffset: "0.3em",
            }}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="study"
      pwa={<MeyPwaMount />}
      nav={() => (
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/" aria-label="MeyLearn home">
              <MeyWordmark element="quill" name={SITE.name.replace(/^Mey/, "")} />
            </Link>
            <NavLinks />
          </div>
          <ModeSwitcher />
        </header>
      )}
      footer={() => (
        <footer className="flex flex-wrap items-center justify-between gap-2 px-6 py-6 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <p className="m-0">{SITE.name} — a Mey enterprise. Fractions → decimals → percentages.</p>
          <p className="m-0 font-mono text-xs">mastery ≥ 80% unlocks the next skill</p>
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
