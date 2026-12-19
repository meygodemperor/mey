import { describe, expect, it } from "vitest";
import { ELEMENTS } from "../src/elements";
import { ELEMENT_THEMES } from "../src/brand/builtin";
import {
  getElementTheme,
  listElementThemes,
  registerElementTheme,
  resolveMeyComponent,
} from "../src/brand/registry";
import { elementAccent, themeVarsFor } from "../src/brand/MeyMode";
import { MeyButton } from "../src/components/MeyButton";
import { MeyCard } from "../src/components/MeyCard";

function Placeholder() {
  return null;
}

function token(vars: { [key: string]: unknown } | object, name: string): unknown {
  return (vars as Record<string, unknown>)[name];
}

describe("element-brand registry", () => {
  it("registers every element", () => {
    // ELEMENT_THEMES is a Partial map by design (c12fc8d): voiced entries
    // only; accent/wordmark-only elements resolve via genericTheme.
    const listed = listElementThemes();
    expect(listed).toHaveLength(Object.keys(ELEMENT_THEMES).length);
    expect(new Set(listed.map((t) => t.element))).toEqual(new Set(Object.keys(ELEMENT_THEMES)));
    for (const e of ELEMENTS) expect(getElementTheme(e.id), e.id).toBeDefined();
  });

  it("declares non-empty mode support with one canonical set, alt only when dual", () => {
    for (const theme of listElementThemes()) {
      expect(theme.modes.length, `${theme.element} modes`).toBeGreaterThan(0);
      expect(theme.modes.every((m) => m === "dark" || m === "light")).toBe(true);
      expect(token(theme.tokens, "--primary"), `${theme.element} canonical primary`).toBeDefined();
      if (theme.modes.length === 1) {
        expect(theme.tokensAlt, `${theme.element} single-mode has no alt`).toBeUndefined();
      } else {
        expect(theme.tokensAlt, `${theme.element} dual-mode alt`).toBeDefined();
      }
    }
  });

  it("resolves shadow to the generic fallback", () => {
    expect(resolveMeyComponent("shadow", "MeyButton", Placeholder)).toBe(Placeholder);
    expect(resolveMeyComponent("shadow", "MeyCard", Placeholder)).toBe(Placeholder);
  });

  it("resolves lightning to its remaining override set", () => {
    for (const slot of ["MeyBackground", "MeyWordmark", "MeyNav", "MeyDivider"] as const) {
      expect(resolveMeyComponent("lightning", slot, Placeholder), slot).not.toBe(Placeholder);
    }
    // Button/card moved to theme voices (paper) in the phase-2 cutover.
    expect(resolveMeyComponent("lightning", "MeyButton", Placeholder)).toBe(Placeholder);
    expect(resolveMeyComponent("lightning", "MeyCard", Placeholder)).toBe(Placeholder);
    expect(resolveMeyComponent("lightning", "MeyTablet", Placeholder)).toBe(Placeholder);
  });

  it("makes lightning dual-mode with paper canonical", () => {
    const theme = getElementTheme("lightning");
    expect(theme.modes).toEqual(["light", "dark"]);
    expect(theme.tokensAlt).toBeDefined();
    expect(token(theme.tokens, "--background")).toBe("#f6f3ea");
    expect(token(theme.tokens, "--foreground")).toBe("#0a0a0a");
    expect(token(theme.tokens, "--primary")).toBe("#f9c440");
    expect(token(theme.tokens, "--accent")).toBe("#ffe9a3");
    expect(token(theme.tokens, "--border")).toBe("#0a0a0a");
    expect(token(theme.tokens, "--radius")).toBe("0.75rem");
    expect(token(theme.tokensAlt ?? {}, "--background")).toBe("#0a0a0a");
    expect(token(theme.tokensAlt ?? {}, "--foreground")).toBe("#f6f3ea");
    expect(token(theme.tokensAlt ?? {}, "--primary")).toBe("#f9c440");
  });

  it("keeps lightning colour accent-only", () => {
    const extras = getElementTheme("lightning").extras ?? {};
    expect(token(extras, "--color-accent")).toBe("#F9C440");
    expect(token(extras, "--color-accent2")).toBeUndefined();
    expect(token(extras, "--color-marker")).toBeUndefined();
    expect(token(extras, "--font-heading")).toContain("--font-load-bricolage");
    expect(token(extras, "--font-body")).toContain("--font-load-figtree");
  });

  it("resolves lightning by canonical position, not the literal mode name", () => {
    expect(token(themeVarsFor("lightning", "light"), "--background")).toBe("#f6f3ea");
    expect(token(themeVarsFor("lightning", "dark"), "--background")).toBe("#0a0a0a");
    expect(token(themeVarsFor("lightning", "light"), "--color-accent")).toBe("#F9C440");
  });

  it("resolves fire and sun to their remaining overrides", () => {
    // Button/card voices live in the theme packs now (brutal/porcelain).
    expect(resolveMeyComponent("fire", "MeyButton", Placeholder)).toBe(Placeholder);
    expect(resolveMeyComponent("fire", "MeyCard", Placeholder)).not.toBe(Placeholder);
    expect(resolveMeyComponent("sun", "MeyButton", Placeholder)).toBe(Placeholder);
    expect(resolveMeyComponent("sun", "MeyCard", Placeholder)).toBe(Placeholder);
    // sanity: the proxies themselves are real components
    expect(typeof MeyButton).toBe("function");
    expect(typeof MeyCard).toBe("function");
  });

  it("exposes an override slot for every elemental component", () => {
    const slots = [
      "MeyWordmark", "MeyHeroWordmark", "MeyQR", "MeyButton", "MeyCard", "MeyBackground",
      "MeyTablet", "MeyGlyphCard", "MeyDivider", "MeyCountdown",
      "MeySkeleton", "MeyError", "MeyEmpty", "MeyInput", "MeyLabel",
      "MeySelect", "MeySwitch", "MeyTabs", "MeyTag",
    ] as const;
    for (const slot of slots) {
      expect(resolveMeyComponent("shadow", slot, Placeholder), slot).toBe(Placeholder);
    }
  });

  it("falls back to neutral for unknown elements — never throws", () => {
    const theme = getElementTheme("void");
    expect(theme.modes).toEqual(["dark", "light"]);
    expect(resolveMeyComponent("void", "MeyButton", Placeholder)).toBe(Placeholder);
  });

  it("locks fire dark-only and sun light-only", () => {
    expect(getElementTheme("fire").modes).toEqual(["dark"]);
    expect(getElementTheme("sun").modes).toEqual(["light"]);
    expect(getElementTheme("sun").tokensAlt).toBeUndefined();
  });

  it("voices fire canonical tokens in agency values", () => {
    const tokens = getElementTheme("fire").tokens;
    expect(token(tokens, "--background")).toBe("#0d0505");
    expect(token(tokens, "--foreground")).toBe("#ffecec");
    expect(token(tokens, "--primary")).toBe("#ffe600");
  });

  it("voices sun canonical tokens in porcelain values", () => {
    const tokens = getElementTheme("sun").tokens;
    expect(token(tokens, "--background")).toBe("#faf8f6");
    expect(token(tokens, "--foreground")).toBe("#1a0b0b");
    expect(token(tokens, "--primary")).toBe("#ff4400");
  });

  it("themeVarsFor resolves single-mode elements unconditionally", () => {
    expect(token(themeVarsFor("fire", "light"), "--primary")).toBe("#ffe600");
    expect(token(themeVarsFor("fire", "dark"), "--primary")).toBe("#ffe600");
    expect(token(themeVarsFor("sun", "dark"), "--background")).toBe("#faf8f6");
    expect(token(themeVarsFor("sun", "light"), "--background")).toBe("#faf8f6");
  });

  it("themeVarsFor resolves dual elements by mode", () => {
    // Round 11: shadow carries the terminal pack tokens (owner-directed
    // deprecation of prompt; see elements.ts nameplate).
    expect(token(themeVarsFor("shadow", "dark"), "--background")).toBe("#080808");
    expect(token(themeVarsFor("shadow", "light"), "--background")).toBe("#fafafa");
  });

  it("elementAccent reads the canonical ELEMENTS accent table", () => {
    for (const e of ELEMENTS) expect(elementAccent(e.id), e.id).toBe(e.accent);
  });

  it("supports runtime registration", () => {
    const base = getElementTheme("shadow");
    registerElementTheme({ ...base, label: "Shadow+" });
    expect(getElementTheme("shadow").label).toBe("Shadow+");
    registerElementTheme(base);
    expect(getElementTheme("shadow").label).toBe("Shadow");
  });
});
