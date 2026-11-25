import type { ReactNode } from "react";
import { StoneTablet } from "@meygod/core";

export default function Page({
  title,
  tagline,
  children,
}: {
  title: string;
  tagline: string;
  children?: ReactNode;
}) {
  return (
    <StoneTablet beam>
      <div className="flex flex-col items-center text-center">
        <span
          className="mb-5 font-mono text-[10px] uppercase tracking-[0.2em] text-accent"
          style={{ textShadow: "0 0 10px rgba(255,6,6,0.6)" }}
        >
          MeyGOD · The App
        </span>
        <h1
          className="font-heading text-4xl font-bold uppercase tracking-[0.15em] text-text md:text-6xl"
          style={{
            textShadow:
              "0 0 12px rgba(255,6,6,0.5), 0 0 30px rgba(255,6,6,0.25)",
          }}
        >
          {title}
        </h1>
        <p className="mt-4 max-w-md text-sm text-text-muted md:text-base">
          {tagline}
        </p>
        {children && <div className="mt-10">{children}</div>}
        <p className="mt-16 font-mono text-[10px] uppercase tracking-[0.15em] text-text-muted/60">
          This chamber is being consecrated
        </p>
      </div>
    </StoneTablet>
  );
}
