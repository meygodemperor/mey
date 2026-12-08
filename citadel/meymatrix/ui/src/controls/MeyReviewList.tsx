/**
 * MeyReviewList — the multi-part form's final look-over: one full
 * drop-shadow box (ink border, hard offset shadow, paper fill), titled
 * label/value rows inside, optional footer slot for the commit button.
 * The one place in a step flow where a heavy box earns its keep.
 */
"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { useMeyElementTheme } from "../brand/MeyMode";
import { resolveMeyComponent } from "../brand/registry";

export interface MeyReviewRow {
  label: ReactNode;
  value: ReactNode;
}

export interface MeyReviewListProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  rows: MeyReviewRow[];
  /** Heading inside the box. */
  title?: ReactNode;
  /** Footer slot — the commit button lands here. */
  footer?: ReactNode;
  element?: MeyElement;
  className?: string;
}

export interface MeyReviewListImplProps extends MeyReviewListProps {
  element: MeyElement;
}

export function MeyReviewList(props: MeyReviewListProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyReviewList");
  const Impl = resolveMeyComponent<MeyReviewListImplProps>(element, "MeyReviewList", MeyReviewListFallback);
  return <Impl {...props} element={element} />;
}

function MeyReviewListFallback({ rows, title, footer, element, className, style, ...rest }: MeyReviewListImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <div
      {...rest}
      className={cn("grid content-start gap-2", className)}
      style={{
        border: "2px solid var(--foreground, #1a0b0b)",
        borderRadius: 6,
        background: "var(--card, #fff)",
        boxShadow: "4px 4px 0 var(--foreground, #1a0b0b)",
        padding: "1rem",
        ...theme.vars,
        ...style,
      }}
      data-mey-review-list
      data-element={element}
    >
      {title && <p className="m-0 text-sm font-bold">{title}</p>}
      <dl className="m-0 grid gap-1.5 text-sm">
        {rows.map((row, i) => (
          <div key={i} className="flex gap-2">
            <dt className="font-bold opacity-70">{row.label}</dt>
            <dd className="m-0 min-w-0 break-words">{row.value}</dd>
          </div>
        ))}
      </dl>
      {footer && <div>{footer}</div>}
    </div>
  );
}
