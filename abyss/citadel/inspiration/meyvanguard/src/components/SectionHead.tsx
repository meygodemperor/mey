"use client";

import type { CSSProperties } from "react";
import { MeyEye } from "@meygod/core";

/** Scope a section accent onto its subtree as `--dir-accent`. */
export const accent = (hex: string) => ({ "--dir-accent": hex } as CSSProperties);

/**
 * SectionHead — the shared centred header block for the poster sections:
 * an enterprise eye, the section name, its accent tagline and a blurb.
 * Used by both the landing sections and the roadmap.
 */
export default function SectionHead({
  brand,
  label,
  name,
  tagline,
  blurb,
}: {
  brand: Parameters<typeof MeyEye>[0]["brand"];
  label: string;
  name: string;
  tagline: string;
  blurb: string;
}) {
  return (
    <div className="mb-10 flex flex-col items-center gap-3 text-center">
      <div className="w-[110px]">
        <MeyEye brand={brand} fluid label={label} />
      </div>
      <h2 className="whitespace-nowrap text-4xl font-bold sm:text-5xl">{name}</h2>
      <p className="font-heading text-lg" style={{ color: "var(--dir-accent)" }}>
        {tagline}
      </p>
      <p className="max-w-xl text-sm leading-relaxed text-[var(--color-text-muted)]">{blurb}</p>
    </div>
  );
}
