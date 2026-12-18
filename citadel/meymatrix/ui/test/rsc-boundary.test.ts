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
// 89 → 93 in loop round 8: MeyActivityBar, MeyMinimap, MeyBreadcrumb,
// MeyTitleBar, MeyStatusBar take callbacks/render buttons — as server
// components their internal handlers cannot serialize across client
// boundaries (theme-check page proved it at runtime).
// 93 → 101 in loop round 10: MeyChatComposer, MeyToolCall, MeyDiffView,
// MeyMarkdown, MeyQuestionCard, MeyTodoPanel, MeyUsageMeter,
// MeyModelPicker — the OpenCode-replica chat set (all interactive/stateful).
// 101 → 102 in round 11: MeyToolRun (aggregated tool-run summary).
// 102 → 104: MeyAgentPicker, MeyWorkingIndicator (generic AI-interface set).
// 104 → 105: MeyTranscript (walker + scroll ownership).
// 105 → 109: MeySessionList, MeyContextPanel, MeyReviewPanel, MeyTabStrip.
// 109 → 110: MeyMandalaTabs (open/closed state machine + focus handling).
// 110 → 111: MeyGraphEditor (selection, drag, link mode, dialog state).
// 111 → 112: MeyActionCard (select handler + keyboard activation).
// 112 → 113: MeyMasterDetailLayout (onBack callback).
// 113 → 114: works/MeyRespondControl (onToggle callback crosses the boundary).
// 114 → 115: MeyHashScroll (promoted from showcase theme-check; useEffect
// scrolls the hashed element into view on mount — browser API only).
// 115 → 116: MeyWaterWordmark (712d991 water canon lockup, client mark).
// 116 → 117: MeySlideshowShell (chromeless deck shell, client wrapper).
const CLIENT_FILE_BUDGET = 117;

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
