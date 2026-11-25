"use client";

import type { MeyNavImplProps } from "../../nav/MeyNav";
import { MeyNavImpl } from "../../nav/MeyNav";
import { cn } from "../../cn";
import "./lightning.css";

/**
 * MeyLightningNav — lightning's MeyNav re-build.
 *
 * A thin skin over the ordinary nav: the structure, mobile panel and
 * accessibility live in `MeyNavImpl`; lightning only adds its class so the
 * ink bar / mono links / yellow CTA voice applies.
 */
export function MeyLightningNav({ className, ...props }: MeyNavImplProps) {
  return <MeyNavImpl {...props} className={cn("mey-nav--lightning", className)} />;
}
