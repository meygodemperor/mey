/**
 * MeyStepSection — one titled group inside a multi-part form. The section's
 * name rides a small ink-bordered, hard-shadow tag in the brand's comic
 * voice; the fields beneath stay plain. No wrapping box — the shadow marks
 * the section *names*, sparingly, never slabbing the whole form.
 */
"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { useMeyElementTheme } from "../brand/MeyMode";
import { resolveMeyComponent } from "../brand/registry";

export interface MeyStepSectionProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Small glyph for the section tag. */
  icon: ReactNode;
  /** The section's name — rendered in the tag. */
  title: ReactNode;
  /** Right-side control, usually the row's add button. */
  action?: ReactNode;
  /** Optional count chip text, shown after the title. */
  count?: ReactNode;
  element?: MeyElement;
  className?: string;
}

export interface MeyStepSectionImplProps extends MeyStepSectionProps {
  element: MeyElement;
}

export function MeyStepSection(props: MeyStepSectionProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyStepSection");
  const Impl = resolveMeyComponent<MeyStepSectionImplProps>(element, "MeyStepSection", MeyStepSectionFallback);
  return <Impl {...props} element={element} />;
}

function MeyStepSectionFallback({
  icon,
  title,
  action,
  count,
  element,
  className,
  style,
  children,
  ...rest
}: MeyStepSectionImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <div
      {...rest}
      className={cn("grid content-start gap-2", className)}
      style={{ ...theme.vars, ...style }}
      data-mey-step-section
      data-element={element}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5"
          style={{
            border: "2px solid var(--foreground, #1a0b0b)",
            borderRadius: 3,
            background: "var(--card, #fff)",
            boxShadow: "3px 3px 0 var(--foreground, #1a0b0b)",
            padding: "0.2em 0.65em",
            fontSize: "0.7rem",
            fontWeight: 700,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "var(--foreground, #1a0b0b)",
          }}
        >
          {icon}
          {title}
          {count !== undefined && (
            <span style={{ opacity: 0.7 }} aria-hidden="true">
              · {count}
            </span>
          )}
        </span>
        {action}
      </div>
      <div className="grid content-start gap-1.5">{children}</div>
    </div>
  );
}
