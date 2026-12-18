import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyWordmark } from "../src/wordmark/MeyWordmark";
import { themeVarsFor } from "../src/brand/MeyMode";
import { getElementTheme } from "../src/brand/registry";
import { MeyEye } from "../src/eye/MeyEye";

describe("MeyWordmark", () => {
  it("renders MeyHero as the canon water lockup", () => {
    const html = renderToStaticMarkup(<MeyWordmark element="water" />);
    expect(html).toContain("mey-wordmark--hero");
    expect(html).not.toContain("mey-wordmark--generic");
    expect(html).toContain('aria-label="MeyHero"');
    expect(html).toContain(">Mey</span>");
    expect(html).toContain(">Hero</span>");
    expect(html).not.toContain(">Water</span>");
    expect(html).toContain("--mey-wordmark-accent:#0066ff");
  });

  it("renders an enterprise title when the mark is overridden", () => {
    const html = renderToStaticMarkup(<MeyWordmark element="earth" name="Foundry" />);
    expect(html).toContain("mey-wordmark--generic");
    expect(html).toContain('aria-label="MeyFoundry"');
    expect(html).toContain(">Mey</span>");
    expect(html).toContain(">Foundry</span>");
    expect(html).not.toContain(">Earth</span>");
    expect(html).toContain("--mey-wordmark-accent:#cc00ff");
  });

  it("flips the prefix ink with the requested mode, independent of the element", () => {
    const light = renderToStaticMarkup(<MeyWordmark element="water" mode="light" />);
    const dark = renderToStaticMarkup(<MeyWordmark element="water" mode="dark" />);
    expect(light).toContain('data-mode="light"');
    expect(dark).toContain('data-mode="dark"');
    expect(light).toContain("--mey-wordmark-accent:#0066ff");
    expect(dark).toContain("--mey-wordmark-accent:#0066ff");
  });

  it("keeps the canon titles for fire, sun and way", () => {
    for (const element of ["fire", "sun", "way"] as const) {
      const html = renderToStaticMarkup(<MeyWordmark element={element} />);
      expect(html).toContain(`data-wordmark-element="${element}"`);
      expect(html).not.toContain("mey-wordmark--generic");
    }
    const sun = renderToStaticMarkup(<MeyWordmark element="sun" />);
    expect(sun).toContain('aria-label="MeyAvatar"');
    expect(sun).toContain(">Avatar</span>");
  });

  it("renders MeyPower as the canon lightning lockup", () => {
    const html = renderToStaticMarkup(<MeyWordmark element="lightning" />);
    expect(html).toContain("mey-wordmark--lightning");
    expect(html).not.toContain("mey-wordmark--generic");
    expect(html).toContain('data-wordmark-element="lightning"');
    expect(html).toContain('aria-label="MeyPower"');
    expect(html).toContain(">Mey</span>");
    expect(html).toContain(">Power</span>");
    expect(html).toContain("--mey-wordmark-accent:#F9C440");
  });

  it("honours a renamed enterprise in the sun and lightning canon lockups", () => {
    const sun = renderToStaticMarkup(<MeyWordmark element="sun" name="Daybreak" />);
    expect(sun).toContain('aria-label="MeyDaybreak"');
    expect(sun).toContain(">Daybreak</span>");
    expect(sun).not.toContain(">Avatar</span>");
    expect(sun).not.toContain("mey-wordmark--generic");

    const lightning = renderToStaticMarkup(<MeyWordmark element="lightning" name="Superpower" />);
    expect(lightning).toContain('aria-label="MeySuperpower"');
    expect(lightning).toContain(">Superpower</span>");
    expect(lightning).not.toContain(">Power</span>");
    expect(lightning).toContain("mey-wordmark--lightning");
  });

  it("flips the lightning prefix ink without touching the accent", () => {
    const light = renderToStaticMarkup(<MeyWordmark element="lightning" mode="light" />);
    const dark = renderToStaticMarkup(<MeyWordmark element="lightning" mode="dark" />);
    expect(light).toContain('data-mode="light"');
    expect(dark).toContain('data-mode="dark"');
    expect(light).toContain("--mey-wordmark-accent:#F9C440");
    expect(dark).toContain("--mey-wordmark-accent:#F9C440");
  });

  it("gives the wordmark-only way a real gateway theme without eye geometry", () => {
    const theme = getElementTheme("way");
    expect(theme.modes).toEqual(["dark", "light"]);
    expect((theme.extras as Record<string, string>)["--color-accent"]).toBe("#9146ef");
    expect((theme.tokens as Record<string, string>)["--background"]).toBe("#07060a");
    expect((themeVarsFor("way", "dark") as Record<string, string>)["--background"]).toBe("#07060a");
    expect(() => renderToStaticMarkup(<MeyEye element={"way" as never} />)).toThrow(
      /wordmark-only/,
    );
  });
});
