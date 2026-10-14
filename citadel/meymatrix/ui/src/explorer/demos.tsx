"use client";

import { ELEMENTS } from "../elements";
import { MeyEye } from "../eye/MeyEye";
import { MeyGateway } from "../gateway/MeyGateway";
import { MeyAxial } from "../axial/MeyAxial";
import { MeyAxialCarousel } from "../carousel/MeyAxialCarousel";
import { MeyButton, type MeyButtonVariant } from "../components/MeyButton";
import { MeyCard } from "../components/MeyCard";
import { MeyAxialNav } from "../nav/MeyAxialNav";
import { MeyGlyph } from "../glyphs/MeyGlyph";
import { isGlyphDrawn } from "../glyphs/paths";
import { MeyTitle } from "../title/MeyTitle";

/** Twelve living eyes — gaze + blink on, sharing per-element idle loops. */
export function EyeGrid({ size = 140 }: { size?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {ELEMENTS.map((e) => (
        <figure key={e.id} className="flex flex-col items-center gap-1">
          <MeyEye element={e.id} size={size} label={`Mey${e.id} watchful eye`} />
          <figcaption className="text-xs uppercase tracking-wide">{e.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** One static eye — the emblem flag on. */
export function StaticEye() {
  return <MeyEye element="wheel" size={180} emblem />;
}

/** Twelve static eyes — the emblem flag on. */
export function StaticGrid({ size = 140 }: { size?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {ELEMENTS.map((e) => (
        <figure key={e.id} className="flex flex-col items-center gap-1">
          <MeyEye element={e.id} size={size} emblem label={`Mey${e.id} emblem`} />
          <figcaption className="text-xs uppercase tracking-wide">{e.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** The mandala — living gateway, centered. */
export function GatewayDemo() {
  return (
    <div className="flex justify-center">
      <MeyGateway width={444} />
    </div>
  );
}

/** The mandala — static gateway, centered. */
export function GatewayStatic() {
  return (
    <div className="flex justify-center">
      <MeyGateway width={444} emblem />
    </div>
  );
}

/** The mandala — hand-drawn glyphs in the same twelve seats, centered. */
export function GatewayGlyph() {
  return (
    <div className="flex justify-center">
      <MeyGateway width={444} glyph />
    </div>
  );
}

/** Both axial seatings, living side by side. */
export function AxialEye() {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <figure className="flex flex-col items-center gap-1">
        <MeyAxial origin="sun" width={320} />
        <figcaption className="text-xs uppercase tracking-wide">Sun</figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-1">
        <MeyAxial origin="lightning" width={320} />
        <figcaption className="text-xs uppercase tracking-wide">Lightning</figcaption>
      </figure>
    </div>
  );
}

/** Both axial seatings, static side by side. */
export function AxialEmblem() {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <figure className="flex flex-col items-center gap-1">
        <MeyAxial origin="sun" width={320} emblem />
        <figcaption className="text-xs uppercase tracking-wide">Sun</figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-1">
        <MeyAxial origin="lightning" width={320} emblem />
        <figcaption className="text-xs uppercase tracking-wide">Lightning</figcaption>
      </figure>
    </div>
  );
}

/** Axial ring — sun preset, wrapping. */
export function CarouselSun() {
  return <MeyAxialCarousel origin="sun" />;
}

/** Axial ring — explicit elements, null origin. */
export function CarouselCustom() {
  return <MeyAxialCarousel origin={null} elements={["fire", "water", "earth", "air", "sky"]} />;
}

/** Axial ring — gateway origin, all twelve in mandala order. */
export function CarouselGateway() {
  return <MeyAxialCarousel origin="gateway" />;
}

const SHOWCASE_VARIANTS: MeyButtonVariant[] = ["default", "destructive", "secondary", "outline", "ghost", "link"];

/** Row label — shadow is unthemed, so it shows as Fallback, not Shadow. */
const SHOWCASE_LABELS = { shadow: "Fallback", fire: "Fire", sun: "Sun" } as const;

/** All six button variants across the fallback and both themes. */
export function ButtonShowcase() {
  return (
    <div className="space-y-4">
      {(["shadow", "fire", "sun"] as const).map((element) => (
        <div key={element} className="flex flex-wrap items-center gap-2">
          <span className="w-16 shrink-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {SHOWCASE_LABELS[element]}
          </span>
          {SHOWCASE_VARIANTS.map((variant) => (
            <MeyButton key={variant} element={element} variant={variant}>
              {variant}
            </MeyButton>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Axial navbar — sun seating, uncontrolled selection. */
export function AxialNavSun() {
  return (
    <div className="relative min-h-28">
      <MeyAxialNav origin="sun" />
    </div>
  );
}

/** Axial navbar — lightning seating, uncontrolled selection. */
export function AxialNavLightning() {
  return (
    <div className="relative min-h-28">
      <MeyAxialNav origin="lightning" />
    </div>
  );
}

/** Axial navbar — every voiced element: fallback, fire, sun. */
export function AxialNavVoices() {
  return (
    <div className="space-y-16">
      {(["shadow", "fire", "sun"] as const).map((element) => (
        <div key={element} className="relative min-h-28">
          <MeyAxialNav element={element} origin="sun" />
        </div>
      ))}
    </div>
  );
}

/** Card frame across the fallback and both themes, with a button nested.
 * Inner content is naked — each card voices its own box (fire carries the
 * source 1rem, sun and fallback carry p-6). */
export function CardShowcase() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {(["shadow", "fire", "sun"] as const).map((element) => (
        <MeyCard key={element} element={element} interactive>
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm font-semibold">{SHOWCASE_LABELS[element]}</p>
            <p className="text-sm text-muted-foreground">The element theme voices the frame.</p>
            <MeyButton element={element} variant="secondary" size="sm">
              Ember
            </MeyButton>
          </div>
        </MeyCard>
      ))}
    </div>
  );
}

/** The hand-drawn glyph set — landed glyphs stroked, the rest pending frames. */
export function GlyphGrid({ size = 111 }: { size?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {ELEMENTS.map((e) => (
        <figure key={e.id} className="flex flex-col items-center gap-1">
          <MeyGlyph element={e.id} size={size} />
          <figcaption className="text-xs uppercase tracking-wide">
            {e.label}
            {isGlyphDrawn(e.id) ? "" : " · pending"}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** The enterprise titles — sun → MeyGOD, way → MeyGateway — over light and
 * dark panels. Only the `Mey` prefix flips with the mode; the mark holds. */
export function TitleShowcase({ size = 48 }: { size?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(["sun", "way"] as const).map((element) => (
        <div key={element} className="space-y-2">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">{element}</div>
          <div className="flex items-center justify-center rounded-md bg-white p-[var(--card-pad,1.5rem)]">
            <MeyTitle element={element} mode="light" style={{ fontSize: size }} />
          </div>
          <div className="flex items-center justify-center rounded-md bg-neutral-950 p-[var(--card-pad,1.5rem)]">
            <MeyTitle element={element} mode="dark" style={{ fontSize: size }} />
          </div>
        </div>
      ))}
    </div>
  );
}
