import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyTheme } from "../src/brand/MeyTheme";
import { themeVarsFor, useMeyMode } from "../src/brand/MeyMode";
import { MeyShell } from "../src/shell/MeyShell";
import { PACK_LEGACY_TOKENS } from "../src/brand/packs.gen";

/**
 * Pack-modes-win contract: an explicit `theme=` pack dictates supported
 * modes and paints its own generated legacy bag, even when the identity
 * element is single-mode (arcade pack [dark, light] on builtin fire
 * [dark]). Before this, MeyModeProvider clamped to the element's modes
 * and apps needed hand-registered alias tokens + !important CSS bridges.
 */
function ModeProbe() {
  const { mode, supported } = useMeyMode();
  return (
    <span>
      {mode}|{supported.join(",")}
    </span>
  );
}

describe("explicit pack modes win over element modes", () => {
  it("themeVarsFor with a packId paints the pack bag (arcade light on fire)", () => {
    const vars = themeVarsFor("fire", "light", "arcade") as Record<string, string>;
    expect(vars["--background"]).toBe(PACK_LEGACY_TOKENS.arcade.light?.["--background"]);
    expect(vars["--background"]).toBe("#fff6ec");
    expect(vars["--font-heading"]).toContain("Unbounded");
    expect(vars["--color-accent"]).toBe("#c2410c");
    expect(vars["colorScheme"]).toBe("light");
  });

  it("themeVarsFor with a packId paints the canonical bag for the pack's first mode", () => {
    const vars = themeVarsFor("fire", "dark", "arcade") as Record<string, string>;
    expect(vars["--background"]).toBe(PACK_LEGACY_TOKENS.arcade.canonical["--background"]);
    const paper = themeVarsFor("lightning", "dark", "paper") as Record<string, string>;
    expect(paper["--background"]).toBe(PACK_LEGACY_TOKENS.paper.dark?.["--background"]);
  });

  it("themeVarsFor without a packId keeps element-only resolution", () => {
    const vars = themeVarsFor("fire", "light") as Record<string, string>;
    // Builtin fire is dark-only: no pack, no light register.
    expect(vars["colorScheme"]).toBe("dark");
    expect(vars["--background"]).toBe("#0d0505");
  });

  it("MeyTheme theme=arcade mode=light does not clamp to the fire element's modes", () => {
    const html = renderToStaticMarkup(
      <MeyTheme theme="arcade" mode="light">
        <ModeProbe />
      </MeyTheme>,
    );
    expect(html).toContain("light|dark,light");
    expect(html).toContain("--background:#fff6ec");
  });

  it("MeyShell theme=arcade exposes the pack's modes to descendants", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="arcade">
        <ModeProbe />
      </MeyShell>,
    );
    expect(html).toContain("dark|dark,light");
  });
});
