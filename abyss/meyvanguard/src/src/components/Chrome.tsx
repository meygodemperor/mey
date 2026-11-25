"use client";

import { useState } from "react";
import { Menu, X, Eye } from "lucide-react";
import { useTheme } from "@/lib/store";
import Wordmark from "./Wordmark";

const LINKS = [
  { href: "#creed", label: "Creed" },
  { href: "#acts", label: "Acts" },
  { href: "#wards", label: "Wards" },
  { href: "#corps", label: "Corps" },
  { href: "#faq", label: "FAQ" },
];

export function Navbar({ onCustomize }: { onCustomize: () => void }) {
  const [open, setOpen] = useState(false);
  const { accent } = useTheme();
  return (
    <header className="fixed left-1/2 top-4 z-50 w-[calc(100%-2rem)] max-w-[1200px] -translate-x-1/2">
      <nav className="glass flex h-16 items-center justify-between rounded-2xl px-4">
        <a href="#top" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="MeyVanguard" className="h-9 w-9" />
          <Wordmark glow="logo" className="text-xl font-semibold tracking-tight" />
        </a>
        <div className="hidden items-center gap-6 text-xs uppercase tracking-widest text-[var(--color-text-muted)] sm:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="transition-colors hover:text-white">
              {l.label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onCustomize}
            className="hidden items-center gap-1.5 rounded-full border border-[var(--color-line-soft)] px-3 py-1.5 text-xs sm:flex"
          >
            <Eye size={13} /> Customize
          </button>
          <a
            href="#join"
            className="rounded-full px-4 py-2 text-xs font-semibold text-white"
            style={{ background: accent }}
          >
            Join Vanguard
          </a>
          <button className="sm:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="glass mt-2 flex flex-col gap-1 rounded-2xl p-3 sm:hidden">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm">
              {l.label}
            </a>
          ))}
          <button onClick={() => { setOpen(false); onCustomize(); }} className="rounded-lg px-3 py-2 text-left text-sm">
            Customize
          </button>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-[var(--color-line)] px-6 py-12 text-center">
      <p className="text-sm text-[var(--color-text-muted)]">
        The eye sees. The hand builds. Muster. Witness. Recall.
      </p>
      <p className="mt-2 text-xs text-[var(--color-caption)]">© 2026 MeyVanguard — dynamic manifesto prototype, frontend only.</p>
    </footer>
  );
}
