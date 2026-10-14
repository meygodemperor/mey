import { describe, it, expect } from "vitest";
import {
  BUILTIN_BRANDS,
  getBrand,
  listBrands,
  registerBrand,
  resolveMeyComponent,
  type MeyBrand,
} from "../src/brands";

describe("brand registry (Layer A contract)", () => {
  it("ships the four built-in brands", () => {
    expect(Object.keys(BUILTIN_BRANDS).sort()).toEqual(
      ["meycult", "meyfoundry", "meygod", "vanguard"].sort()
    );
  });

  it("falls back to meygod for an unknown brand", () => {
    expect(getBrand("does-not-exist").name).toBe("meygod");
  });

  it("registerBrand adds to the live registry without mutating built-ins", () => {
    const before = listBrands().length;
    const custom: MeyBrand = { ...BUILTIN_BRANDS.meygod, name: "test-brand", label: "Test" };
    registerBrand(custom);
    expect(listBrands().length).toBe(before + 1);
    expect(getBrand("test-brand").label).toBe("Test");
    expect(BUILTIN_BRANDS.meygod.label).not.toBe("Test");
  });

  it("resolveMeyComponent prefers a brand override, else the fallback", () => {
    const Fallback = () => null;
    const Override = () => null;
    const brand: MeyBrand = {
      ...BUILTIN_BRANDS.meygod,
      name: "override-brand",
      components: { MeyButton: Override },
    };
    registerBrand(brand);
    expect(resolveMeyComponent("override-brand", "MeyButton", Fallback)).toBe(Override);
    expect(resolveMeyComponent("override-brand", "MeyCard", Fallback)).toBe(Fallback);
  });
});

describe("brand cssVars contract (Layer A)", () => {
  const REQUIRED = ["--color-accent", "--color-bg", "--color-surface", "--color-text"] as const;

  it("every built-in brand declares the required semantic tokens", () => {
    for (const brand of Object.values(BUILTIN_BRANDS)) {
      const vars = brand.cssVars as Record<string, string>;
      for (const key of REQUIRED) {
        expect(vars[key], `${brand.name} missing ${key}`).toBeTruthy();
      }
    }
  });

  it("MeyGod canon accent is never overridden by a brand", () => {
    for (const brand of Object.values(BUILTIN_BRANDS)) {
      const vars = brand.cssVars as Record<string, string>;
      if (vars["--color-meygod"]) expect(vars["--color-meygod"]).toBe("#ff0606");
    }
  });
});
