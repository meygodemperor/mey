import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyProvider } from "../src/provider/MeyProvider";
import { MeyModeProvider } from "../src/brand/MeyMode";
import MeyLightningBackground from "../src/components/lightning/MeyLightningBackground";
import {
  MeyCustomizeProvider,
  type MeyCustomizeConfig,
} from "../src/customize/MeyCustomizeProvider";

const FONTS = {
  heading: [{ key: "heading", label: "Heading", cssVar: "var(--font-load-bricolage)" }],
  body: [{ key: "body", label: "Body", cssVar: "var(--font-load-figtree)" }],
  logo: [{ key: "logo", label: "Logo", cssVar: "var(--font-load-bricolage)" }],
  hero: [{ key: "hero", label: "Hero", cssVar: "var(--font-load-bricolage)" }],
};

function lightningConfig(effects: string[], defaults: Record<string, unknown> = {}): MeyCustomizeConfig {
  return {
    storageKey: `meymatrix-lightning-test-${effects.join("-") || "none"}`,
    defaultElement: "lightning",
    fonts: FONTS,
    effects: effects.map((id) => ({ id, label: id, hint: "" })),
    presets: {},
    defaultPreset: "default",
    defaults: { effects, ...defaults },
  };
}

describe("MeyLightningBackground", () => {
  it("renders the canonical paper mix with zero props", () => {
    const html = renderToStaticMarkup(
      <MeyModeProvider element="lightning">
        <MeyLightningBackground element="lightning" />
      </MeyModeProvider>,
    );
    expect(html).toContain("mey-stage mey-lightning-stage");
    expect(html).toContain("mey-lightning-grid");
    expect(html).toContain("mey-lightning-marker");
    expect(html).toContain("mey-lightning-grain");
    expect(html).toContain('data-effects="grid marker grain"');
    expect(html).toContain('data-element="lightning"');
    expect(html).toContain('data-mey-background');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("--background:#F6F3EA");
    expect(html).toContain("background-size:24px 24px");
  });

  it("renders no layers when the effect list is still", () => {
    const html = renderToStaticMarkup(
      <MeyCustomizeProvider config={lightningConfig(["still"])}>
        <MeyLightningBackground element="lightning" />
      </MeyCustomizeProvider>,
    );
    expect(html).toContain("mey-lightning-stage");
    expect(html).not.toContain("mey-lightning-grid");
    expect(html).not.toContain("mey-lightning-marker");
    expect(html).not.toContain("mey-lightning-grain");
    expect(html).toContain('data-effects="still"');
  });

  it("renders exactly the selected effect", () => {
    const html = renderToStaticMarkup(
      <MeyCustomizeProvider config={lightningConfig(["marker"])}>
        <MeyLightningBackground element="lightning" />
      </MeyCustomizeProvider>,
    );
    expect(html).toContain("mey-lightning-marker");
    expect(html).not.toContain("mey-lightning-grid");
    expect(html).not.toContain("mey-lightning-grain");
  });

  it("drops grain when the theme grain flag is off", () => {
    const html = renderToStaticMarkup(
      <MeyCustomizeProvider config={lightningConfig(["grid", "grain"], { grain: false })}>
        <MeyLightningBackground element="lightning" />
      </MeyCustomizeProvider>,
    );
    expect(html).toContain("mey-lightning-grid");
    expect(html).not.toContain("mey-lightning-grain");
  });

  it("scales the grid with density", () => {
    const html = renderToStaticMarkup(
      <MeyCustomizeProvider config={lightningConfig(["grid"], { density: 132 })}>
        <MeyLightningBackground element="lightning" />
      </MeyCustomizeProvider>,
    );
    expect(html).toContain("background-size:48px 48px");
  });

  it("fills the nearest ancestor when contained", () => {
    const html = renderToStaticMarkup(<MeyLightningBackground element="lightning" contained />);
    expect(html).toContain("position:absolute");
    expect(html).toContain("height:100%");
  });
});
