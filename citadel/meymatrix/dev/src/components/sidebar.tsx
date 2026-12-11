"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MEYMATRIX_EXPLORER } from "@meymatrix/ui/explorer";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const [query, setQuery] = useState("");
  const pathname = usePathname();
  const q = query.trim().toLowerCase();
  const entries = q
    ? MEYMATRIX_EXPLORER.filter(
        (e) => e.name.toLowerCase().includes(q) || e.description.toLowerCase().includes(q),
      )
    : MEYMATRIX_EXPLORER;

  return (
    <aside className="space-y-4">
      <Input
        placeholder="Search components…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search components"
      />
      <nav className="space-y-4" aria-label="Components">
        <div>
          <p className="mb-1 px-2 text-xs font-medium text-muted-foreground">Getting started</p>
          <Link
            href="/"
            className={cn(
              "block rounded-md px-2 py-1.5 text-sm hover:bg-accent",
              pathname === "/" && "bg-accent font-medium",
            )}
          >
            Introduction
          </Link>
          <Link
            href="/showcase/theme-check"
            className={cn(
              "block rounded-md px-2 py-1.5 text-sm hover:bg-accent",
              pathname.startsWith("/showcase/theme-check") && "bg-accent font-medium",
            )}
          >
            Theme check — all components × packs
          </Link>
        </div>
        <div>
          <p className="mb-1 px-2 text-xs font-medium text-muted-foreground">Components</p>
          {entries.map((e) => {
            const href = `/docs/components/${e.id}`;
            return (
              <Link
                key={e.id}
                href={href}
                className={cn(
                  "block rounded-md px-2 py-1.5 text-sm hover:bg-accent",
                  pathname === href && "bg-accent font-medium",
                )}
              >
                {e.name}
              </Link>
            );
          })}
          {entries.length === 0 && (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">No matches.</p>
          )}
        </div>
      </nav>
    </aside>
  );
}
