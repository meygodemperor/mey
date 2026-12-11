import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const srcDir = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

function tsxFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...tsxFiles(p));
    else if (entry.name.endsWith(".tsx")) out.push(p);
  }
  return out;
}

/**
 * The RSC boundary budget (plan §3.4/§F8.1). "use client" should mark only
 * files that call hooks or browser APIs. When you add a legitimate client
 * file, bump this number in the same commit with a reason. When you make a
 * file server-safe, drop the directive and lower it.
 */
// 84 → 89 in loop round 7 batch B: MeyQuickInput, MeyTerminal, MeyMenu,
// MeyToasts (stateful/effects) and MeyEditorTabs (overflow measurement).
const CLIENT_FILE_BUDGET = 89;

describe("RSC boundary", () => {
  it("keeps client components within budget", () => {
    const files = tsxFiles(srcDir);
    const client = files.filter((f) => readFileSync(f, "utf8").includes('"use client"'));
    expect(client.length, `${client.length} client files (budget ${CLIENT_FILE_BUDGET})`).toBeLessThanOrEqual(
      CLIENT_FILE_BUDGET,
    );
  });

  it("server-safe primitives stay server components (no directive)", () => {
    const mustBeServer = [
      "axial/MeyAxial.tsx",
      "axial/MeyAxialCards.tsx",
      "background/MeyCornerGlow.tsx",
      "print/MeyPrintDeck.tsx",
      "print/MeyPrintMarks.tsx",
      "wordmark/MeyChisel.tsx",
    ];
    for (const rel of mustBeServer) {
      expect(readFileSync(join(srcDir, rel), "utf8"), rel).not.toContain('"use client"');
    }
  });
});
