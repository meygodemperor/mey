import type { ComponentType } from "react";
import type { MeyBrand } from "./types";
import { meygod } from "./meygod";
import { vanguard } from "./vanguard";
import { meycult } from "./meycult";
import { meyfoundry } from "./meyfoundry";

export type {
  MeyBrand,
  MeyBrandNavStyle,
  MeyBrandBackgroundStyle,
  MeyBrandInspirationStyle,
  MeyBrandEyeStyle,
  MeyBrandPreset,
  MeyBrandStageConfig,
  MeyFontRole,
  MeyBrandComponents,
  MeySlotProps,
} from "./types";

/** The variants that ship with core. */
export const BUILTIN_BRANDS = {
  meygod,
  vanguard,
  meycult,
  meyfoundry,
} as const;

export type BuiltinEmblemName = keyof typeof BUILTIN_BRANDS;
/** Any registered brand name (built-ins autocomplete; apps may add more). */
export type MeyEmblem = BuiltinEmblemName | (string & {});

/**
 * The live registry. Built-ins are preloaded; apps register their own variants
 * (with implementation overrides) via `registerBrand`.
 */
const registry = new Map<string, MeyBrand>(Object.entries(BUILTIN_BRANDS));

/** Register or replace a brand. Returns the brand for chaining. */
export function registerBrand<T extends MeyBrand>(brand: T): T {
  registry.set(brand.name, brand);
  return brand;
}

/** All registered variants, in insertion order. */
export function listBrands(): MeyBrand[] {
  return Array.from(registry.values());
}

export function getBrand(name: MeyEmblem = "meygod"): MeyBrand {
  return registry.get(name) ?? BUILTIN_BRANDS.meygod;
}

/**
 * Resolve a brand's MeyEye/sigil defaults. Returns an empty object for
 * enterprises that declare none (the built-in default skin — no sticker).
 */
export function getEyeStyle(name: MeyEmblem | undefined): NonNullable<MeyBrand["eye"]> {
  return (name ? getBrand(name).eye : undefined) ?? {};
}

/** Backwards-compatible alias for the built-in registry. */
export const BRANDS = BUILTIN_BRANDS;

/**
 * Resolve a `Mey*` component implementation for a brand.
 *
 * If the brand supplies an override for `key`, it is returned; otherwise the
 * default `Fallback` implementation is used. This is what lets a brand
 * radically alter a component (CSS background vs canvas, etc.).
 */
export function resolveMeyComponent<P>(
  variantName: MeyEmblem | undefined,
  key: string,
  Fallback: ComponentType<P>
): ComponentType<P> {
  const override = getBrand(variantName).components?.[key];
  return (override as ComponentType<P> | undefined) ?? Fallback;
}
