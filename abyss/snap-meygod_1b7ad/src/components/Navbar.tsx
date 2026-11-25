"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Logo from "./Logo";
import { BorderBeam } from "@/components/ui/border-beam";

const links = [
  { label: "Altar", href: "/", external: false },
  { label: "MeyBible", href: "/meybible", external: false },
  { label: "Revelations", href: "/revelations", external: false },
  { label: "Creed", href: "/creed", external: false },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <nav
      className="hidden sm:flex fixed z-50 left-1/2 -translate-x-1/2 items-center rounded-[20px] px-6"
      style={{
        top: "20px",
        height: "68px",
        width: "calc(100% - 48px)",
        maxWidth: "1200px",
        background: "rgba(255,255,255,0.05)",
        backdropFilter: "blur(24px) saturate(160%)",
        WebkitBackdropFilter: "blur(24px) saturate(160%)",
        border: "1px solid rgba(255,6,6,0.12)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.06), 0 0 40px rgba(255,6,6,0.2)",
      }}
    >
      <div
        className="absolute top-0 left-[15%] right-[15%] h-px"
        style={{ background: "linear-gradient(90deg, transparent, rgba(255,6,6,0.4), rgba(255,57,57,0.5), transparent)" }}
      />
      <Logo size={24} className="!gap-2" />
      <div className="flex items-center ml-6 gap-1" suppressHydrationWarning>
        {links.map((link) => {
          const isHome = pathname === "/";
          const active = link.href === "/" ? isHome : pathname.startsWith(link.href);
          const cls = `relative text-xs font-medium uppercase tracking-wider py-2 px-3 rounded-lg transition-colors ${
            mounted && active ? "text-text bg-accent/8" : "text-text-muted hover:text-text hover:bg-accent/5"
          }`;
          return (
            <Link key={link.href} href={link.href} className={cls}>
              {link.label}
            </Link>
          );
        })}
      </div>
      <BorderBeam size={150} duration={8} colorFrom="#ff0606" colorTo="#ff0606" delay={0} />
    </nav>
  );
}
