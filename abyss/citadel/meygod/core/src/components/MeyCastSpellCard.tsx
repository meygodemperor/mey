"use client";

import type { ReactNode } from "react";
import { cn } from "../cn";
import { resolveMeyComponent, type MeyEmblem } from "../brands";

export interface MeyCastSpellCardProps {
  /** Small mono kicker above the title. */
  eyebrow?: string;
  /** The spell / direction name. */
  title: string;
  /** Title color — usually the direction's brand. */
  titleColor?: string;
  /** Small mono caption beneath the title — the spell's registry key. */
  subtitle?: string;
  /** Editable (cast) vs read-only (manifest). */
  editable?: boolean;
  /** The card body — the input the hero edits. */
  children?: ReactNode;
  /** The seal, placed bottom-right so it straddles the card edge. */
  stamp?: ReactNode;
  /** Active brand — resolves implementation overrides. */
  brand?: MeyEmblem;
  className?: string;
}

export type MeyManifestSpellCardProps = Omit<MeyCastSpellCardProps, "editable">;

/**
 * MeyCastSpellCard — the score card for one direction: the hero's mark, its
 * pills and its note, with the spell's seal stamped into the bottom-right
 * corner so it reads half in, half out of the card. `MeyManifestSpellCard` is
 * the read-only twin: same frame, the spell already manifested.
 */
export function MeyCastSpellCard(props: MeyCastSpellCardProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyCastSpellCard", MeySpellCardImpl);
  return <Impl {...props} editable />;
}

export function MeyManifestSpellCard(props: MeyManifestSpellCardProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyManifestSpellCard", MeySpellCardImpl);
  return <Impl {...props} editable={false} />;
}

function MeySpellCardImpl({
  eyebrow,
  title,
  titleColor,
  subtitle,
  editable = true,
  children,
  stamp,
  className,
}: MeyCastSpellCardProps) {
  return (
    <article
      data-editable={editable}
      className={cn("landing-card relative p-5 text-left", className)}
    >
      <header className="min-w-0">
        {eyebrow && (
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--color-text-muted)]">
            {eyebrow}
          </p>
        )}
        <h3
          className="font-heading text-xl font-bold uppercase leading-tight"
          style={titleColor ? { color: titleColor } : undefined}
        >
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 font-mono text-[10px] tracking-wide text-[var(--color-text-muted)]">
            {subtitle}
          </p>
        )}
      </header>

      {children && <div className="mt-4">{children}</div>}

      {stamp && <div className="absolute -bottom-10 -right-6 z-20 sm:-right-8">{stamp}</div>}
    </article>
  );
}
