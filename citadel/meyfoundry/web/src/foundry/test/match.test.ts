import { describe, expect, it } from "vitest";
import { PIECES } from "@/lib/pieces";
import { buildCatalog } from "../catalog";
import { matchReport, rankParts, searchCatalog } from "../match";
import { contrastRatio, ensureContrast, paletteRolesFor } from "../recipes";

const catalog = buildCatalog(PIECES);

describe("piece-matcher", () => {
  it("catalog indexes recipes + vendored modular assets", () => {
    expect(catalog.length).toBeGreaterThan(PIECES.length);
    expect(catalog.some((e) => e.id === "beard-asset" && e.source === "recipe")).toBe(true);
    expect(catalog.some((e) => e.id.startsWith("mod-") && e.source === "vendored")).toBe(true);
    expect(catalog.some((e) => e.id === "acc-pauldrons-female")).toBe(true);
  });

  it("beard intent ranks the asset beard in the beard slot", () => {
    const ranked = rankParts(catalog, { slot: "beard", text: "beard" });
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked.every((r) => r.entry.slot === "beard")).toBe(true);
    const ids = ranked.map((r) => r.entry.id);
    expect(ids).toContain("beard-asset");
    expect(ids).toContain("mask-beard");
  });

  it("hair search finds hairstyle assets in the mask slot", () => {
    const ranked = rankParts(catalog, { slot: "mask", text: "hair" });
    const ids = ranked.map((r) => r.entry.id);
    expect(ids.some((id) => id.startsWith("hair-"))).toBe(true);
    expect(ranked.every((r) => r.entry.slot === "mask")).toBe(true);
  });

  it("pauldron search finds vendored pauldrons", () => {
    const found = searchCatalog(catalog, "pauldron");
    expect(found.map((e) => e.id)).toContain("acc-pauldrons-female");
    expect(found.map((e) => e.id)).toContain("acc-pauldron-male");
  });

  it("gender mismatch is penalised, results are deterministic", () => {
    const q = { slot: "mask", text: "buzzed", gender: "female" as const };
    const a = rankParts(catalog, q).map((r) => r.entry.id);
    const b = rankParts(catalog, q).map((r) => r.entry.id);
    expect(a).toEqual(b);
    expect(a[0]).toBe("hair-buzzed-female");
  });

  it("unknown intent returns no candidates", () => {
    expect(rankParts(catalog, { slot: "beard", text: "zzzqqq" }).length).toBe(0);
    expect(matchReport(catalog, { slot: "beard", text: "zzzqqq" })).toContain("no candidates");
  });

  it("matchReport formats a loop-facing ranking", () => {
    const report = matchReport(catalog, { slot: "belt", text: "sigil" });
    expect(report).toContain("match(slot=belt");
    expect(report).toContain("belt-sigil");
  });
});

describe("palette contrast rule", () => {
  it("already-contrasting pairs pass through unchanged", () => {
    expect(ensureContrast("#5c060e", "#f5f2ea")).toBe("#5c060e");
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });

  it("low-contrast pairs are stepped until they read", () => {
    const fixed = ensureContrast("#dddddd", "#f5f2ea");
    expect(contrastRatio(fixed, "#f5f2ea")).toBeGreaterThanOrEqual(1.35);
    expect(fixed.toLowerCase()).not.toBe("#dddddd");
    const fixedDark = ensureContrast("#222222", "#111111");
    expect(contrastRatio(fixedDark, "#111111")).toBeGreaterThanOrEqual(1.35);
  });

  it("paletteRolesFor applies adjacency contrast", () => {
    const roles = paletteRolesFor({ primary: "#888888", secondary: "#999999", accent: "#aaaaaa" });
    expect(contrastRatio(roles.secondary, roles.primary)).toBeGreaterThanOrEqual(1.35);
    expect(contrastRatio(roles.accent, roles.secondary)).toBeGreaterThanOrEqual(1.35);
  });
});
