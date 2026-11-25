"use client";

import type { ComponentType } from "react";
import { cn } from "../cn";
import { BorderBeam } from "./ui/border-beam";

export interface MenuNavItem {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string; size?: number | string }>;
}

export interface MenuNavProps {
  items: MenuNavItem[];
  activeHref?: string;
  variant?: "rail" | "bottom";
  logo?: React.ReactNode;
  className?: string;
}

const PILL_STYLE: React.CSSProperties = {
  background: "linear-gradient(180deg, #1a0e0e 0%, #130808 100%)",
  border: "2px solid #2a1515",
  boxShadow: "inset 0 2px 20px rgba(0,0,0,0.5), 0 0 40px rgba(255,6,6,0.08)",
};

const HAIRLINE =
  "linear-gradient(90deg, transparent, rgba(255,6,6,0.4), rgba(255,57,57,0.5), transparent)";

function isActive(href: string, activeHref?: string): boolean {
  if (!activeHref) return false;
  if (href === "/") return activeHref === "/";
  return activeHref === href || activeHref.startsWith(href + "/");
}

export function MenuNav({
  items,
  activeHref,
  variant = "rail",
  logo,
  className,
}: MenuNavProps) {
  if (variant === "bottom") {
    return (
      <nav
        aria-label="primary"
        className={cn(
          "fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-[20px] px-3 py-2",
          className
        )}
        style={PILL_STYLE}
      >
        <span
          className="pointer-events-none absolute top-0 left-[15%] right-[15%] h-px"
          style={{ background: HAIRLINE }}
        />
        {items.map((item) => {
          const active = isActive(item.href, activeHref);
          const Icon = item.icon;
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 transition-colors",
                active
                  ? "text-text"
                  : "text-text-muted hover:text-text hover:bg-accent/5"
              )}
            >
              <Icon
                size={20}
                className={cn(active && "drop-shadow-[0_0_8px_rgba(255,6,6,0.8)]")}
              />
              <span className="text-[9px] font-medium uppercase tracking-widest leading-none">
                {item.label}
              </span>
            </a>
          );
        })}
        <BorderBeam size={140} duration={8} colorFrom="#ff0606" colorTo="#ff0606" />
      </nav>
    );
  }

  return (
    <nav
      aria-label="primary"
      className={cn(
        "fixed top-1/2 left-4 z-50 flex w-[210px] -translate-y-1/2 flex-col gap-1 rounded-[20px] px-3 py-4",
        className
      )}
      style={PILL_STYLE}
    >
      <span
        className="pointer-events-none absolute top-[15%] bottom-[15%] left-0 w-px"
        style={{ background: HAIRLINE }}
      />
      {logo && (
        <div className="mb-2 flex items-center gap-2 border-b border-line px-3 pb-4">
          {logo}
        </div>
      )}
      {items.map((item) => {
        const active = isActive(item.href, activeHref);
        const Icon = item.icon;
        return (
          <a
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors",
              active
                ? "bg-accent/8 text-text"
                : "text-text-muted hover:bg-accent/5 hover:text-text"
            )}
          >
            {active && (
              <span
                className="absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-full bg-accent"
                style={{ boxShadow: "0 0 8px rgba(255,6,6,0.8)" }}
              />
            )}
            <Icon size={18} />
            {item.label}
          </a>
        );
      })}
      <BorderBeam size={160} duration={8} colorFrom="#ff0606" colorTo="#ff0606" />
    </nav>
  );
}
