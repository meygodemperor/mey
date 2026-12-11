import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MEY_COMPONENT_KEYS } from "../src/brand/keys.gen";
import { isMeyL2Token, MEY_L2_TOKENS, MEY_REQUIRED_TOKENS } from "../src/tokens";

const manifest = (await import("../mey.manifest.mjs")) as {
  entries: Record<string, { category: string; unresolved?: boolean }>;
};
describe("mey.manifest", () => {
  it("is the single source of the component key list", () => {
    expect(Object.keys(manifest.entries).sort()).toEqual([...MEY_COMPONENT_KEYS].sort());
  });

  it("has no duplicate or empty names", () => {
    const set = new Set(MEY_COMPONENT_KEYS);
    expect(set.size).toBe(MEY_COMPONENT_KEYS.length);
    for (const k of MEY_COMPONENT_KEYS) expect(k.startsWith("Mey")).toBe(true);
  });

  it("knows which slots are unresolved and keeps the number honest", () => {
    const unresolved = Object.entries(manifest.entries).filter(([, e]) => e.unresolved);
    // 6 slots have no resolveMeyComponent consumer today (Batch B removed the MeyShrineNav phantom).
    expect(unresolved.length).toBe(6);
  });
});

describe("L2 token schema", () => {
  it("requires a complete base palette", () => {
    expect(MEY_REQUIRED_TOKENS.length).toBeGreaterThanOrEqual(13);
  });

  it("base/theme.css defines every required token", () => {
    const css = readFileSync(new URL("../src/themes/base/theme.css", import.meta.url), "utf8");
    for (const token of MEY_REQUIRED_TOKENS) {
      expect(css).toContain(`${token}:`);
    }
  });

  it("neutral/theme.css only declares allowed L2 tokens", () => {
    const css = readFileSync(new URL("../src/themes/neutral/theme.css", import.meta.url), "utf8");
    const declared = [...css.matchAll(/(--mey-[a-z0-9-]+)\s*:/g)].map((m) => m[1]);
    for (const name of new Set(declared)) {
      expect(isMeyL2Token(name), `${name} is not in the L2 schema`).toBe(true);
    }
  });

  it("wildcards match scale suffixes and reject unknown ones", () => {
    expect(isMeyL2Token("--mey-radius-md")).toBe(true);
    expect(isMeyL2Token("--mey-radius-full")).toBe(true);
    expect(isMeyL2Token("--mey-radius-huge")).toBe(false);
    expect(isMeyL2Token("--mey-space-6")).toBe(true);
    expect(isMeyL2Token("--mey-font-heading")).toBe(true);
    expect(isMeyL2Token("--mey-font-heading")).toBe(true);
    expect(isMeyL2Token("--mey-frieze")).toBe(false);
  });

  it("has no duplicate token names", () => {
    expect(MEY_L2_TOKENS.length).toBe(new Set(MEY_L2_TOKENS.map((t) => t.name)).size);
  });
});
