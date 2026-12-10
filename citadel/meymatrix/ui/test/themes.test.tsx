import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ELEMENT_THEMES } from "../src/brand/builtin";
import { getMeyTheme, listMeyThemes, resolveThemeElementTheme, themeIdentity } from "../src/brand/themes";
import { MeyShell } from "../src/shell/MeyShell";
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
    expect(resolveThemeElementTheme("signal")).toBe(ELEMENT_THEMES.style);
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

describe("MeyShell theme prop", () => {
  it("renders the theme's identity without an element prop", () => {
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

  it("unknown theme falls back to neutral without throwing", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="nope">
        <p>Nope</p>
      </MeyShell>,
    );
    expect(html).toContain('data-element="nope"');
  });
});
