"use client";

import Link from "next/link";
import {
  MeyEyeCarousel,
  type MeyEyeCarouselItem,
  type MeyNavLinkProps,
} from "@meygod/core";
import { CARDS, type CardId } from "@meygod/core/trials";
import { SLOT_SLUGS } from "@meygod/core/trials";

/** Next link adapted to core's framework-free link contract. */
function AppLink({ href, className, style, children, ...rest }: MeyNavLinkProps) {
  return (
    <Link href={href} className={className} style={style} {...rest}>
      {children}
    </Link>
  );
}

/** Every direction on the wheel, in mandala order — six lights, then MeyGod. */
const ITEMS: MeyEyeCarouselItem[] = CARDS.map((meta) => ({
  id: meta.id,
  label: meta.label,
  brand: meta.brand,
  color: meta.color,
  href: `/trials/${SLOT_SLUGS[meta.id]}`,
  title: `${meta.label} — ${meta.attribute}`,
}));

/** TrialCarousel — the trials' sigil wheel. Selecting a direction navigates. */
export default function TrialCarousel({ value }: { value: CardId }) {
  return <MeyEyeCarousel items={ITEMS} value={value} motion="auto" LinkComponent={AppLink} />;
}
