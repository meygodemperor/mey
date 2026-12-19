/**
 * Built-heroes index (owner add-on): file-based round heroes
 * (characters/<slug>/state.json) as one-click editor presets.
 * Pure helpers (no fs, no DOM) so the /api/characters route and the
 * MeyForgePanel share one definition of a "built hero" and Node
 * tests can pin the fixture exclusion without a server.
 */

export interface BuiltHero {
  slug: string;
  name: string;
  baseId: string;
  /** false for test-fixture states (scratch-*, smoke-*, posetest*) */
  preset: boolean;
}

/** Slugs that are harness fixtures, not round-built heroes. */
const FIXTURE_SLUG_RE = /^(scratch-|smoke-|posetest)/;

export function isFixtureSlug(slug: string): boolean {
  return FIXTURE_SLUG_RE.test(slug);
}

/** Sort preset heroes first (by display name), fixtures after. */
export function sortBuiltHeroes(heroes: BuiltHero[]): BuiltHero[] {
  return [...heroes].sort((a, b) => {
    if (a.preset !== b.preset) return a.preset ? -1 : 1;
    return a.name.localeCompare(b.name) || a.slug.localeCompare(b.slug);
  });
}

/**
 * Normalize raw {slug, name?, baseId?} rows from disk into the
 * index payload: string names only (slug fallback), fixtures
 * flagged, sorted preset-first.
 */
export function normalizeBuiltHeroIndex(
  rows: { slug: string; name?: unknown; baseId?: unknown }[],
): BuiltHero[] {
  const heroes: BuiltHero[] = [];
  for (const row of rows) {
    if (!row.slug) continue;
    heroes.push({
      slug: row.slug,
      name: typeof row.name === "string" && row.name.trim() ? row.name : row.slug,
      baseId: typeof row.baseId === "string" && row.baseId ? row.baseId : "superhero-male",
      preset: !isFixtureSlug(row.slug),
    });
  }
  return sortBuiltHeroes(heroes);
}

/** The panel lists round-built presets only (fixtures stay API-visible). */
export function presetHeroes(heroes: BuiltHero[]): BuiltHero[] {
  return heroes.filter((h) => h.preset);
}
