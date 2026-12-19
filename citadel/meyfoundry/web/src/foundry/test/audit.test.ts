import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Grep-audit (Phase C.4): no naked primitive constructors in
 * hero-facing code. Forbidden ctor names may only appear inside
 * the sculpt/cloth/props whitelist (construction buried inside
 * sculpt helpers is the sanctioned pattern). Scans components +
 * foundry top-level modules (not the test dir itself).
 */

const FORBIDDEN = [
  "SphereGeometry",
  "BoxGeometry",
  "CylinderGeometry",
  "PlaneGeometry",
  "CircleGeometry",
  "ConeGeometry",
  "TorusGeometry",
  "CapsuleGeometry",
  "LatheGeometry",
];
// build patterns dynamically so this file never self-matches
const PATTERN = new RegExp(
  `\\b(${FORBIDDEN.join("|")}|${FORBIDDEN.map((n) => n[0].toLowerCase() + n.slice(1)).join("|")})\\b`,
);

const WHITELIST = new Set([
  "foundry/sculpt.ts",
  "foundry/cloth.ts",
  "foundry/props.ts",
]);

function collect(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = `${dir}/${entry}`;
    if (statSync(full).isDirectory()) {
      if (entry !== "test") collect(full, out);
    } else if (/\.tsx?$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

describe("naked-primitive grep-audit", () => {
  it("no forbidden geometry ctors outside the sculpt/cloth/props whitelist", () => {
    const srcRoot = fileURLToPath(new URL("../../", import.meta.url));
    const files = [
      ...collect(`${srcRoot}components`),
      ...collect(`${srcRoot}foundry`),
      ...collect(`${srcRoot}app`),
    ].filter((f) => {
      const rel = f.slice(srcRoot.length).replace(/^\//, "");
      return !WHITELIST.has(rel) && !rel.endsWith("external.d.ts");
    });
    expect(files.length).toBeGreaterThan(0);
    const violations: string[] = [];
    for (const file of files) {
      const rel = file.slice(srcRoot.length).replace(/^\//, "");
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        if (PATTERN.test(line)) violations.push(`${rel}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(violations, violations.join("\n")).toEqual([]);
  });
});
