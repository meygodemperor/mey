import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  isFixtureSlug,
  normalizeBuiltHeroIndex,
  presetHeroes,
} from "@/lib/built-heroes";

/**
 * Built-heroes preset index (owner add-on): file-based round heroes
 * surface in the editor as one-click presets. The pure index logic
 * is pinned here; the /api/characters route is verified live.
 */
describe("built heroes index", () => {
  it("flags fixtures, keeps presets, sorts presets first by name", () => {
    const heroes = normalizeBuiltHeroIndex([
      { slug: "superman", name: "Superman", baseId: "superhero-male" },
      { slug: "scratch-c2", name: "Scratch C2", baseId: "superhero-male" },
      { slug: "batman", name: "Batman", baseId: "superhero-male" },
      { slug: "god-emperor", name: "GodEmperor", baseId: "superhero-male" },
      { slug: "smoke-hero", name: "Smoke Hero", baseId: "superhero-male" },
      { slug: "posetest2", name: "Pose Test 2", baseId: "superhero-male" },
    ]);
    expect(isFixtureSlug("scratch-c2f")).toBe(true);
    expect(isFixtureSlug("superman")).toBe(false);
    expect(presetHeroes(heroes).map((h) => h.slug)).toEqual([
      "batman",
      "god-emperor",
      "superman",
    ]);
    // fixtures remain API-visible, after every preset
    expect(heroes.slice(3).every((h) => !h.preset)).toBe(true);
    expect(heroes).toHaveLength(6);
  });

  it("falls back to slug/base defaults for partial state rows", () => {
    const [hero] = normalizeBuiltHeroIndex([{ slug: "mystery-hero" }]);
    expect(hero).toMatchObject({
      slug: "mystery-hero",
      name: "mystery-hero",
      baseId: "superhero-male",
      preset: true,
    });
  });

  it("real characters/ directory contains the three round heroes as presets", () => {
    const root = fileURLToPath(new URL("../../../characters", import.meta.url));
    const rows: { slug: string; name?: unknown; baseId?: unknown }[] = [];
    for (const slug of readdirSync(root).sort()) {
      try {
        const state = JSON.parse(
          readFileSync(`${root}/${slug}/state.json`, "utf8"),
        ) as { name?: unknown; baseId?: unknown };
        rows.push({ slug, name: state.name, baseId: state.baseId });
      } catch {
        continue;
      }
    }
    const slugs = presetHeroes(normalizeBuiltHeroIndex(rows)).map((h) => h.slug);
    expect(slugs).toContain("batman");
    expect(slugs).toContain("superman");
    expect(slugs).toContain("god-emperor");
  });
});
