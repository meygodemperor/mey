import type { AnchorHTMLAttributes, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyAsLink, MeyBaseProps } from "../types";

export interface MeyAnchorProps
  extends AnchorHTMLAttributes<HTMLAnchorElement>,
    MeyBaseProps,
    MeyAsLink {
  children: ReactNode;
}

/**
 * MeyAnchor — the shared link primitive.
 *
 * Renders the app's `linkComponent` (e.g. Next `Link`) when supplied, else a
 * plain `<a>`. This is how primitives get client-side routing without importing
 * any framework.
 */
export function MeyAnchor({
  brand,
  href,
  linkComponent,
  cssVars,
  className,
  style,
  children,
  ...props
}: MeyAnchorProps) {
  const Link = linkComponent;
  const shared = {
    className: cn("mey-anchor transition-colors hover:text-accent", className),
    style: { ...cssVars, ...style },
    "data-mey-anchor": true,
    "data-mey-brand": brand ?? undefined,
  };

  if (Link && href) {
    return (
      <Link href={href} {...shared} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} {...shared} {...props}>
      {children}
    </a>
  );
}
