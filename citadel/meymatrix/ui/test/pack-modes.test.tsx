import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyTheme } from "../src/brand/MeyTheme";
import { themeVarsFor, useMeyMode } from "../src/brand/MeyMode";
import { MeyShell } from "../src/shell/MeyShell";
import { MeyButton } from "../src/components/MeyButton";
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

/**
 * Self-scoping pack vars: components that paint their own inline
 * themeVarsFor bag (MeyButton via useMeyElementTheme) must paint the
 * AMBIENT PACK's bag when `theme=` is explicit — the identity element's
 * bag must not override the pack (Matrix/Superpower root cause).
 */
describe("self-scoping components paint the ambient pack, not the identity element", () => {
  it("charge light button computes the charge light accent", () => {
    const html = renderToStaticMarkup(
      <MeyTheme theme="charge" mode="light">
        <MeyButton>Charge</MeyButton>
      </MeyTheme>,
    );
    // Pack light bag (packs.gen.ts charge.light), not lightning's own.
    expect(html).toContain("--primary:#8a6100");
    expect(html).toContain("--background:#faf5e9");
    expect(html).toContain("--color-accent:#f9c440");
  });

  it("observatory dark button computes the observatory accent", () => {
    const html = renderToStaticMarkup(
      <MeyTheme theme="observatory" mode="dark">
        <MeyButton>Observatory</MeyButton>
      </MeyTheme>,
    );
    expect(html).toContain("--primary:#d90429");
    expect(html).toContain("--color-accent:#990000");
    expect(html).toContain("--background:#07060a");
  });

  it("element-only button keeps element resolution (backwards compat)", () => {
    const html = renderToStaticMarkup(<MeyButton element="fire">Fire</MeyButton>);
    // Builtin fire elements bag, no pack anywhere in scope.
    expect(html).toContain("--background:#0d0505");
    expect(html).not.toContain("--primary:#8a6100");
  });

  it("useMeyElementTheme inherits the pack through an element-only inner scope", () => {
    function Probe() {
      const { mode, packId } = useMeyMode();
      return <span>{`${mode}|${packId ?? "none"}`}</span>;
    }
    const html = renderToStaticMarkup(
      <MeyTheme theme="charge" mode="light">
        <Probe />
      </MeyTheme>,
    );
    expect(html).toContain("light|charge");
  });
});

/**
 * Cross-element rule (2026-12-18 incident): an ambient pack paints only
 * its identity element's surfaces. MeyAvatar binds flare (identity sun);
 * before this rule the flare bag repainted every element-scoped surface
 * under it — nav labels got JetBrains Mono, Transcend body got Space
 * Grotesk, and the scorecard grade tag was flare-orange at every score.
 */
describe("cross-element resolution ignores the ambient pack bag", () => {
  it("another element under a foreign pack keeps its own accent + register", () => {
    const vars = themeVarsFor("water", "dark", "flare") as Record<string, string>;
    expect(vars["--color-accent"]).toBe("#0066ff");
    expect(vars["--background"]).not.toBe(PACK_LEGACY_TOKENS.flare.canonical["--background"]);
  });

  it("sun under flare paints sun voice fonts (MeyAvatar regression)", () => {
    const vars = themeVarsFor("sun", "light", "flare") as Record<string, string>;
    expect(vars["--font-body"]).toContain("Oswald");
    expect(vars["--font-body"]).not.toContain("Space Grotesk");
    expect(vars["--font-label"]).toContain("Oswald");
    expect(vars["--font-label"]).not.toContain("JetBrains Mono");
    expect(vars["--font-logo"]).toContain("Chakra Petch");
  });

  it("the flare bag itself carries sun voice fonts", () => {
    const bag = PACK_LEGACY_TOKENS.flare.canonical;
    expect(bag["--font-body"]).toContain("Oswald");
    expect(bag["--font-label"]).toContain("Oswald");
  });
});

describe("on-accent ink is element-owned in the identity case", () => {
  it("sun under flare keeps sun's white --primary-foreground (solid-tag regression)", () => {
    const vars = themeVarsFor("sun", "light", "flare") as Record<string, string>;
    expect(vars["--primary-foreground"]).toBe("#ffffff");
  });

  it("charge under lightning keeps the element ink (near-black, unchanged)", () => {
    const vars = themeVarsFor("lightning", "light", "charge") as Record<string, string>;
    const elementOnly = themeVarsFor("lightning", "light") as Record<string, string>;
    expect(vars["--primary-foreground"]).toBe(elementOnly["--primary-foreground"]);
  });

  it("arcade on fire keeps bag ink (pack exceeds element modes)", () => {
    const vars = themeVarsFor("fire", "light", "arcade") as Record<string, string>;
    expect(vars["--primary-foreground"]).toBe(PACK_LEGACY_TOKENS.arcade.light?.["--primary-foreground"]);
  });
});

describe("cross-element --primary re-pin", () => {
  it("foreign-element resolution restores the element accent as --primary", () => {
    const cross = themeVarsFor("cross", "dark", "flare") as Record<string, string>;
    expect(cross["--primary"]).toBe("#ff0606");
    const earth = themeVarsFor("earth", "dark", "flare") as Record<string, string>;
    expect(earth["--primary"]).toBe("#cc00ff");
  });

  it("sky themed pair survives the fortress bag spread (fg re-pinned)", () => {
    const skyLight = themeVarsFor("sky", "light", "flare") as Record<string, string>;
    expect(skyLight["--primary"]).toBe("#44ffff");
    expect(skyLight["--primary-foreground"]).toBe("#12263f");
  });

  it("identity resolution keeps the pack register --primary", () => {
    const obs = themeVarsFor("shadow", "dark", "observatory") as Record<string, string>;
    expect(obs["--primary"]).toBe(PACK_LEGACY_TOKENS.observatory.dark?.["--primary"] ?? PACK_LEGACY_TOKENS.observatory.canonical["--primary"]);
  });
});
