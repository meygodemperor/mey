import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ELEMENT_THEMES } from "../src/brand/builtin";
import { getMeyTheme, listMeyThemes, resolveThemeElementTheme, themeIdentity } from "../src/brand/themes";
import { MeyButton } from "../src/components/MeyButton";
import { MeyTheme } from "../src/brand/MeyTheme";
import { MeyShell } from "../src/shell/MeyShell";
import { MeyWordmark } from "../src/wordmark/MeyWordmark";
import { MeyTitle } from "../src/title/MeyTitle";
import { getElementTheme, registerElementTheme } from "../src/brand/registry";
import { themes as manifestThemes } from "../mey.manifest.mjs";

type TokenBag = Record<string, string | undefined>;

describe("theme registry (compatibility bridge)", () => {
  it("derives its list from the manifest and hides the base layer", () => {
    const manifestIds = Object.keys(manifestThemes).filter((id) => id !== "base");
    expect(listMeyThemes().map((t) => t.id).sort()).toEqual([...manifestIds].sort());
  });

  it("carries identity internally", () => {
    expect(getMeyTheme("porcelain")?.identity).toBe("sun");
    expect(getMeyTheme("brutal")?.identity).toBe("fire");
    expect(getMeyTheme("paper")?.identity).toBe("lightning");
    expect(getMeyTheme("signal")?.identity).toBe("style");
    expect(getMeyTheme("way")?.identity).toBe("way");
    expect(getMeyTheme("neutral")?.identity).toBe("any");
  });

  it("aliases voiced packs onto today's element-theme data (zero visual change)", () => {
    expect(resolveThemeElementTheme("porcelain")).toBe(ELEMENT_THEMES.sun);
    expect(resolveThemeElementTheme("brutal")).toBe(ELEMENT_THEMES.fire);
    expect(resolveThemeElementTheme("paper")).toBe(ELEMENT_THEMES.lightning);
    // style is wordmark-only with no builtin entry (Partial map): signal
    // resolves through the generic fallback for its identity element.
    expect(resolveThemeElementTheme("signal")).toMatchObject({ element: "style" });
    expect((resolveThemeElementTheme("signal").tokens as TokenBag)["--primary"]).toBe("#737373");
  });

  it("never throws: neutral and unknown ids fall back to generic", () => {
    const neutral = resolveThemeElementTheme("neutral");
    expect(neutral.element).toBe("neutral");
    expect((neutral.tokens as TokenBag)["--primary"]).toBe("#737373");

    const unknown = resolveThemeElementTheme("nope");
    expect(unknown.element).toBe("nope");
    expect((unknown.tokens as TokenBag)["--primary"]).toBe("#737373");
  });

  it("identity lookup: known packs, unknown ids, and neutral", () => {
    expect(themeIdentity("porcelain")).toBe("sun");
    expect(themeIdentity("nope")).toBe("nope");
    expect(themeIdentity("neutral")).toBeUndefined();
    expect(themeIdentity(undefined)).toBeUndefined();
  });
});

describe("L2 runtime bridge", () => {
  it("themeVarsFor derives the semantic tokens from the legacy tokens", async () => {
    const { themeVarsFor } = await import("../src/brand/MeyMode");
    const vars = themeVarsFor("shadow", "dark") as Record<string, string | undefined>;
    expect(vars["--mey-accent"]).toBe("var(--primary, #737373)");
    expect(vars["--mey-highlight"]).toBe("var(--accent, #262626)");
    expect(vars["--mey-text"]).toBe("var(--foreground, #fafafa)");
    expect(vars["--mey-ring"]).toBe("var(--ring, #737373)");
    expect(vars["--mey-font-heading"]).toContain("--font-heading");
  });

  it("a slotted button resolves its accent through the bridge", () => {
    const html = renderToStaticMarkup(<MeyButton element="water">Flow</MeyButton>);
    expect(html).toContain("--mey-accent:var(--primary");
  });
});

describe("MeyShell theme prop", () => {  it("renders the theme's identity without an element prop", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="porcelain">
        <p>Porcelain</p>
      </MeyShell>,
    );
    expect(html).toContain('data-element="sun"');
    expect(html).toContain("--primary:#ff4400");
  });

  it("renders way identity for the way theme", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="way">
        <p>Way</p>
      </MeyShell>,
    );
    expect(html).toContain('data-element="way"');
  });

  it("warns once when the deprecated element prop is used", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderToStaticMarkup(
      <MeyShell element="sun">
        <p>Deprecated</p>
      </MeyShell>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("deprecated");
    warn.mockRestore();
  });

  it("unknown theme falls back to the default identity without throwing", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="nope">
        <p>Nope</p>
      </MeyShell>,
    );
    // Deliberate contract change (iteration 2): unknown packs warn and fall
    // back to sun instead of stamping the bogus id as an element.
    expect(html).toContain('data-element="sun"');
    expect(html).not.toContain('data-element="nope"');
  });
});

describe("way single registration (F2.11)", () => {
  it("way keeps its tokens and both lockup overrides regardless of import order", () => {
    const way = getElementTheme("way");
    expect((way.tokens as Record<string, string>)["--primary"]).toBe("#9146ef");
    expect(way.components?.MeyWordmark).toBeDefined();
    expect(way.components?.MeyTitle).toBeDefined();
    expect(typeof MeyWordmark).toBe("function");
    expect(typeof MeyTitle).toBe("function");
  });

  it("registerElementTheme merges instead of clobbering", () => {
    const base = {
      element: "water" as never,
      label: "MergeTest",
      modes: ["dark"] as const,
      tokens: { "--primary": "#111111" } as never,
      nav: { background: "#000", font: "x" },
      components: { MeyButton: (() => null) as never },
    };
    registerElementTheme(base as never);
    registerElementTheme({
      ...base,
      tokens: {} as never,
      components: { MeyCard: (() => null) as never },
    } as never);
    const merged = getElementTheme("water");
    expect((merged.tokens as Record<string, string>)["--primary"]).toBe("#111111");
    expect(merged.components?.MeyButton).toBeDefined();
    expect(merged.components?.MeyCard).toBeDefined();
  });
});

describe("MeyTheme standalone scope", () => {
  it("scopes a primitive with no provider and no element prop", () => {
    const html = renderToStaticMarkup(
      <MeyTheme theme="porcelain">
        <MeyButton>Press</MeyButton>
      </MeyTheme>,
    );
    expect(html).toContain('data-mey-theme="porcelain"');
    expect(html).toContain('data-element="sun"');
    expect(html).toContain("--mey-accent:var(--primary");
    expect(html).toContain("data-mey-button");
  });

  it("clamps an unsupported mode to the pack's first mode", () => {
    const html = renderToStaticMarkup(
      <MeyTheme theme="porcelain" mode="dark">
        <p>x</p>
      </MeyTheme>,
    );
    expect(html).toContain('data-mey-mode="light"');
  });

  it("unknown theme does not throw", () => {
    const html = renderToStaticMarkup(
      <MeyTheme theme="nope">
        <p>x</p>
      </MeyTheme>,
    );
    expect(html).toContain('data-mey-theme="nope"');
  });
});
