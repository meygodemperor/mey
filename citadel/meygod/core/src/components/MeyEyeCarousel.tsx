"use client";

import type { ComponentType } from "react";
import { cn } from "../cn";
import { MeyEye, type MeyEyeBrand } from "../eye";
import { resolveMeyComponent, type MeyEmblem } from "../brands";
import { toEyeMotion, type MeyMotion } from "../lib/motion";
import { MeyTagBox } from "./MeyTagBox";
import type { MeyNavLinkProps } from "./MeyNav";

export interface MeyEyeCarouselItem {
  /** Stable key — also what `value` matches against. */
  id: string;
  /** Short uppercase label worn under the sigil. */
  label: string;
  /** Which MeyEye sigil geometry / brand to render. */
  brand: MeyEyeBrand;
  /** Brand accent; defaults to the sigil's own accent. */
  color?: string;
  /** Where selecting this sigil goes. */
  href: string;
  /** Small stat line under the flanking labels. */
  stat?: string;
  /** Longer tooltip / aria title. */
  title?: string;
}

export interface MeyEyeCarouselProps {
  /** The sigils on the wheel, left → right. */
  items: MeyEyeCarouselItem[];
  /** Focused item id — enthroned, larger, in the center. */
  value?: string;
  /** Current motion policy from the theme engine. */
  motion?: MeyMotion;
  /** Active brand — resolves implementation overrides. */
  brand?: MeyEmblem;
  /** Framework link (e.g. next/link). Defaults to a plain anchor. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  className?: string;
}

const AnchorLink = ({ href, className, style, children, ...rest }: MeyNavLinkProps) => (
  <a href={href} className={className} style={style} {...rest}>
    {children}
  </a>
);

function SideSigil({
  item,
  Link,
  eyeMotion,
}: {
  item: MeyEyeCarouselItem;
  Link: ComponentType<MeyNavLinkProps>;
  eyeMotion: "auto" | "full" | "off";
}) {
  return (
    <Link
      href={item.href}
      role="tab"
      aria-selected="false"
      aria-label={item.stat ? `${item.label} — ${item.stat}` : item.label}
      title={item.title ?? item.label}
      className="flex flex-col items-center gap-1 px-0 transition-transform hover:-translate-y-0.5 sm:px-1"
      style={{ color: "var(--color-text)" }}
    >
      <span className="block w-9 sm:w-12">
        <MeyEye brand={item.brand} fluid glow={false} motion={eyeMotion} label={item.label} />
      </span>
      <span className="text-center font-heading text-[9px] font-bold uppercase leading-tight tracking-wide text-text-muted sm:text-[10px]">
        {item.label}
      </span>
      {item.stat && (
        <span className="font-mono text-[9px] leading-none text-text-muted">{item.stat}</span>
      )}
    </Link>
  );
}

/**
 * MeyEyeCarousel — the sigil wheel. The focused direction is enthroned in the
 * center (large, stickered, glowing) wearing its label tag; the rest flank it
 * left and right as smaller statue sigils. Every sigil renders full-color —
 * emphasis is size/position only, never muted. Framework-agnostic via an
 * injected Link.
 */
export function MeyEyeCarousel(props: MeyEyeCarouselProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyEyeCarousel", MeyEyeCarouselImpl);
  return <Impl {...props} />;
}

function MeyEyeCarouselImpl({
  items,
  value,
  motion = "auto",
  LinkComponent = AnchorLink,
  className,
}: MeyEyeCarouselProps) {
  const Link = LinkComponent;
  const eyeMotion = toEyeMotion(motion);
  const selected = items.find((i) => i.id === value) ?? items[0];
  const rest = items.filter((i) => i.id !== selected?.id);
  const half = Math.ceil(rest.length / 2);
  const left = rest.slice(0, half);
  const right = rest.slice(half);
  const color = selected?.color ?? "#ff0606";

  return (
    <div
      className={cn("flex items-center justify-center gap-1 sm:gap-2", className)}
      role="tablist"
      aria-label="Focus direction"
    >
      <div className="flex flex-1 items-center justify-around">
        {left.map((item) => (
          <SideSigil key={item.id} item={item} Link={Link} eyeMotion={eyeMotion} />
        ))}
      </div>

      <div
        className="relative flex w-20 shrink-0 flex-col items-center pb-6 sm:w-[104px]"
        role="tab"
        aria-selected="true"
        aria-label={selected?.label}
      >
        {selected && (
          <>
            <span
              className="block w-full"
              style={{ filter: `drop-shadow(0 0 12px ${color}59)` }}
            >
              <MeyEye
                brand={selected.brand}
                fluid
                float={false}
                bodyMotion="still"
                glow={color}
                sticker
                motion={eyeMotion}
                label={selected.title ?? selected.label}
              />
            </span>
            <MeyTagBox
              color="red"
              size="md"
              tint={color}
              className="absolute bottom-0 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap"
            >
              {selected.label}
            </MeyTagBox>
          </>
        )}
      </div>

      <div className="flex flex-1 items-center justify-around">
        {right.map((item) => (
          <SideSigil key={item.id} item={item} Link={Link} eyeMotion={eyeMotion} />
        ))}
      </div>
    </div>
  );
}
