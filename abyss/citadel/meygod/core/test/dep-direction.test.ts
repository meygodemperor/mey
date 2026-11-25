import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const coreSrc = join(here, "..", "src");
const uiSrc = join(here, "..", "..", "ui", "src");

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(p);
  }
  return out;
}

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

describe("dependency direction (Layer A contract)", () => {
  it("@meygod/ui never imports @meygod/core", () => {
    const offenders = walk(uiSrc).filter((f) =>
      /from\s+["']@meygod\/core/.test(stripComments(readFileSync(f, "utf8")))
    );
    expect(offenders).toEqual([]);
  });

  it("@meygod/core never imports @meygod/ui's explorer (keeps core lean)", () => {
    const offenders = walk(coreSrc).filter((f) =>
      /from\s+["']@meygod\/ui\/explorer/.test(stripComments(readFileSync(f, "utf8")))
    );
    expect(offenders).toEqual([]);
  });

  it("@meygod/ui resolves no brand registry", () => {
    const offenders = walk(uiSrc).filter((f) =>
      /resolveMeyComponent|getBrand\(|listBrands\(/.test(stripComments(readFileSync(f, "utf8")))
    );
    expect(offenders).toEqual([]);
  });
});
