import { describe, expect, it } from "vitest";
import { WAY_THEME } from "../src/brand/builtin";
import { PACK_LEGACY_TOKENS } from "../src/brand/packs.gen";
import { getElementTheme } from "../src/brand/registry";
import { themeVarsFor } from "../src/brand/MeyMode";

const manifest = (await import("../mey.manifest.mjs")) as {
  themes: Record<string, { identity: string; modes: string[] }>;
};

/**
 * The `way` (MeyGateway) parity contract: the builtin way theme, the
 * registered theme the runtime resolves, and the manifest `way` pack must
 * agree on modes — and the light ("dawn") register must actually paint
 * from committed code, with no component-module side-effect registration.
 */
describe("way theme parity (builtin = registered = manifest)", () => {
  it("builtin WAY_THEME modes match the manifest way pack modes", () => {
    expect(manifest.themes.way.identity).toBe("way");
    expect(WAY_THEME.modes).toEqual(manifest.themes.way.modes);
  });

  it("the registry resolves way to the builtin theme (fresh-clone behaviour)", () => {
    const registered = getElementTheme("way");
    expect(registered.modes).toEqual(WAY_THEME.modes);
    expect(registered.tokens).toEqual(WAY_THEME.tokens);
    expect(registered.tokensAlt).toEqual(WAY_THEME.tokensAlt);
    expect(registered.components?.MeyWordmark).toBeDefined();
    expect(registered.components?.MeyTitle).toBeDefined();
  });

  it("is dual-mode with a light nav surface", () => {
    expect(WAY_THEME.modes).toHaveLength(2);
    expect(WAY_THEME.tokensAlt).toBeDefined();
    expect(WAY_THEME.nav.backgroundLight).toBeTruthy();
  });

  it("token bags derive from the generated way pack tokens", () => {
    const tokens = WAY_THEME.tokens as Record<string, string>;
    const tokensAlt = WAY_THEME.tokensAlt as Record<string, string>;
    for (const [k, v] of Object.entries(PACK_LEGACY_TOKENS.way.canonical)) {
      expect(tokens[k]).toBe(v);
    }
    for (const [k, v] of Object.entries(PACK_LEGACY_TOKENS.way.light ?? {})) {
      expect(tokensAlt[k]).toBe(v);
    }
  });

  it("paints the dawn register in light mode via themeVarsFor", () => {
    const dawn = themeVarsFor("way", "light") as Record<string, string>;
    expect(dawn["--background"]).toBe(PACK_LEGACY_TOKENS.way.light?.["--background"]);
    expect(dawn["colorScheme"]).toBe("light");
    const void_ = themeVarsFor("way", "dark") as Record<string, string>;
    expect(void_["--background"]).toBe(PACK_LEGACY_TOKENS.way.canonical["--background"]);
  });
});
