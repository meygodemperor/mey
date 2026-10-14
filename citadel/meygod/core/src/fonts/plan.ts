import { getBrand, type MeyFontRole, type MeyEmblem } from "../brands";
import { meyFont } from "../fonts/registry";
import type { MeyCustomizeConfig } from "../components/MeyCustomizeProvider";

/**
 * Font load planner — the pruning contract.
 *
 * An app can ship the **full** `MEY_FONT_REGISTRY` catalog in dev (so the
 * customize picker offers everything) while loading only the handful of faces
 * it actually renders in production. This derives that minimal set:
 *
 *   1. the brand's `stage.fonts` (the canonical faces the shell wires), plus
 *   2. the faces named by the app's `defaults` (its pinned canonical theme).
 *
 * Everything else can be dropped from the production `<link>`/next/font set;
 * a face that is missing simply falls back to the role variable.
 */
export interface MeyFontLoadPlan {
  /** Font keys to load in production. */
  keys: string[];
  /** The same set, as the CSS variables to emit. */
  cssVars: string[];
  /** Role → cssVar the shell should wire (from the brand's stage). */
  roles: Partial<Record<MeyFontRole, string>>;
}

/** The `defaults` fields that name a font key, by role. */
const ROLE_KEYS: MeyFontRole[] = ["heading", "body", "logo", "hero"];

function roleFontKey(defaults: MeyCustomizeConfig["defaults"], role: MeyFontRole): string | undefined {
  if (!defaults) return undefined;
  const map: Record<MeyFontRole, keyof NonNullable<MeyCustomizeConfig["defaults"]>> = {
    heading: "headingFont",
    body: "bodyFont",
    mono: "bodyFont",
    logo: "logoFont",
    hero: "heroFont",
    god: "logoFont",
  };
  const value = defaults[map[role]];
  return typeof value === "string" ? value : undefined;
}

/** Build the minimal production font load plan for a brand + config. */
export function meyFontLoadPlan(brand: MeyEmblem, config?: MeyCustomizeConfig): MeyFontLoadPlan {
  const b = getBrand(brand);
  const keys = new Set<string>();
  const roles: Partial<Record<MeyFontRole, string>> = {};

  const stageFonts = b.stage?.fonts ?? {};
  for (const [role, cssVar] of Object.entries(stageFonts) as [MeyFontRole, string][]) {
    roles[role] = cssVar;
    // Map the cssVar back to a registry key when it is a `--font-load-*` var.
    const key = cssVar.includes("--font-load-")
      ? cssVar.replace(/var\(--font-load-|\).*/g, "")
      : undefined;
    if (key) keys.add(key);
  }

  for (const role of ROLE_KEYS) {
    const key = roleFontKey(config?.defaults, role);
    if (key) keys.add(key);
  }

  const cssVars = [...keys]
    .map((k) => meyFont(k)?.cssVar)
    .filter((v): v is string => Boolean(v));

  return { keys: [...keys], cssVars, roles };
}
