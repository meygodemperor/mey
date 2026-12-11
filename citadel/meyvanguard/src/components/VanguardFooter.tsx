import Link from "next/link";
import { MeyEye, MeyWordmark } from "@meymatrix/ui";
import ModeSwitcher from "./ModeSwitcher";
import SeatStatus from "./SeatStatus";

const FOOTER_LINKS = [
  { href: "/", label: "Home" },
  { href: "/constitution", label: "Constitution" },
  { href: "/roadmap", label: "Roadmap" },
] as const;

/**
 * VanguardFooter — the live footer: small abyss eye + wordmark,
 * the awakening line, founding-document links, the mode switch, and
 * the prototype colophon. Centred, hairline-ruled.
 */
export default function VanguardFooter() {
  return (
    <footer className="relative z-10 px-6 pt-12 pb-10 text-center" style={{ borderTop: "1px solid var(--mey-line)" }}>
      <div className="flex items-center justify-center gap-2">
        <span className="block w-7" aria-hidden>
          <MeyEye element="abyss" fluid emblem label="MeyVanguard abyss eye" />
        </span>
        <MeyWordmark element="abyss" name="Vanguard" />
      </div>
      <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Awaken. Overcome. Transcend.
      </p>
      <nav aria-label="MeyVanguard documents" className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {FOOTER_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="font-mono text-[11px] uppercase tracking-[0.2em] transition hover:opacity-100"
            style={{ color: "var(--mey-text-muted)" }}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="mt-5 flex justify-center">
        <SeatStatus />
      </div>
      <div className="mt-6 flex justify-center">
        <ModeSwitcher />
      </div>
      <p className="mt-6 text-xs" style={{ color: "var(--mey-text-muted)" }}>
        © 2026 MeyVanguard — a frontend prototype. Bellville · Cape Town · 4 November 2026.
      </p>
    </footer>
  );
}
