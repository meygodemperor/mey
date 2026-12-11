import type { CSSProperties, ReactNode } from "react";
import { MeyEye, type MeyCoreElement } from "@meymatrix/ui";

/** Element accents from the kit's element table (abyss #ff0066 home). */
export const ELEMENT_ACCENTS: Record<string, string> = {
  sun: "#ff4400",
  earth: "#cc00ff",
  sky: "#44ffff",
  abyss: "#ff0066",
  water: "#0066ff",
  air: "#22e06a",
  fire: "#ffe600",
};

/** Light-mode ink companions — the same accents deepened to pass on paper. */
export const ELEMENT_ACCENTS_INK: Record<string, string> = {
  sun: "#c22e00",
  earth: "#a300cc",
  sky: "#007a7a",
  abyss: "#c4004d",
  water: "#0047b3",
  air: "#0d7a3e",
  fire: "#7a5c00",
};

interface Props {
  element: MeyCoreElement;
  title: string;
  accentLine: string;
  intro?: string;
  align?: "center" | "left";
  children?: ReactNode;
}

/**
 * DirectionHeader — a section's head in the landing register: the
 * element's kit eye (110px, glowing in its accent), the section
 * title, the accent line in display type, and the muted intro.
 * Scopes `--dir-accent` for the cards and pills inside the section.
 */
export default function DirectionHeader({ element, title, accentLine, intro, align = "center", children }: Props) {
  const accent = ELEMENT_ACCENTS[element] ?? "#ff0066";
  const ink = ELEMENT_ACCENTS_INK[element] ?? "#c4004d";
  const centered = align === "center";
  return (
    <div
      className={`mb-10 flex flex-col gap-3 ${centered ? "items-center text-center" : "items-start text-left"}`}
      style={{ "--dir-accent": accent, "--dir-accent-ink": ink } as CSSProperties}
    >
      <div className="w-[110px]" aria-hidden>
        <MeyEye element={element} fluid crop glow={accent} label={`${title} eye`} />
      </div>
      <h2 className="text-4xl font-bold whitespace-nowrap sm:text-5xl" style={{ color: "var(--mey-text)" }}>
        {title}
      </h2>
      <p className="vg-accent-line text-lg" style={{ color: "var(--dir-accent)" }}>
        {accentLine}
      </p>
      {intro && (
        <p
          className="max-w-xl text-sm leading-relaxed"
          style={{ color: "var(--mey-text-muted)", marginInline: centered ? "auto" : undefined }}
        >
          {intro}
        </p>
      )}
      {children}
    </div>
  );
}
