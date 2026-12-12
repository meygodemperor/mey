import { describe, expect, it } from "vitest";
import type { CSSProperties } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyShell } from "../src/shell/MeyShell";
import { MeyButton } from "../src/components/MeyButton";
import type { MeyCustomizeConfig } from "../src/customize/MeyCustomizeProvider";

const CONFIG: MeyCustomizeConfig = {
  storageKey: "meymatrix-shell-test-v1",
  defaultElement: "water",
  fonts: {
    heading: [{ key: "heading", label: "Heading", cssVar: "var(--font-test-heading)" }],
    body: [{ key: "body", label: "Body", cssVar: "var(--font-test-body)" }],
    logo: [{ key: "logo", label: "Logo", cssVar: "var(--font-test-logo)" }],
    hero: [{ key: "hero", label: "Hero", cssVar: "var(--font-test-hero)" }],
  },
  effects: [],
  presets: {},
  defaultPreset: "default",
  defaults: { accent: "#123456" },
};

describe("MeyShell", () => {
  it("scopes raw content to the selected element", () => {
    const html = renderToStaticMarkup(
      <MeyShell element="sun">
        <h1>Raw heading</h1>
      </MeyShell>,
    );
    expect(html).toContain('data-element="sun"');
    expect(html).toContain("--background:#faf8f6");
    expect(html).toContain("color-scheme:light");
    expect(html).toContain("Raw heading");
  });

  it("provides the element to children that omit it", () => {
    const html = renderToStaticMarkup(
      <MeyShell element="air">
        <MeyButton>Ember</MeyButton>
      </MeyShell>,
    );
    expect(html).toContain('data-element="air"');
    expect(html).toContain("--primary:#22e06a");
  });

  it("lets config vars win, then explicit cssVars win last", () => {
    const configHtml = renderToStaticMarkup(
      <MeyShell config={CONFIG}>
        <p>Configured</p>
      </MeyShell>,
    );
    expect(configHtml).toContain("--color-accent:#123456");

    const explicitHtml = renderToStaticMarkup(
      <MeyShell config={CONFIG} cssVars={{ "--color-accent": "#abcdef" } as CSSProperties}>
        <p>Explicit</p>
      </MeyShell>,
    );
    expect(explicitHtml).toContain("--color-accent:#abcdef");
  });

  it("scopes lightning to its paper canon", () => {
    const html = renderToStaticMarkup(
      <MeyShell element="lightning">
        <p>Paper</p>
      </MeyShell>,
    );
    expect(html).toContain('data-element="lightning"');
    expect(html).toContain("--background:#f6f3ea");
    expect(html).toContain("color-scheme:light");
    expect(html).toContain("mey-lightning-stage");
  });

  it("forwards backgroundLayers/backgroundFxExclude to the stage", () => {
    const html = renderToStaticMarkup(
      <MeyShell element="sun" backgroundLayers={["halftone"]} backgroundFxExclude={["caption"]}>
        <p>Staged</p>
      </MeyShell>,
    );
    expect(html).toContain('data-mey-layer="halftone"');
    expect(html).not.toContain("mey-avatar-caption");
  });

  it("iosBacking plate renders only when opted in (default off)", () => {
    const off = renderToStaticMarkup(
      <MeyShell element="sun">
        <p>Plain</p>
      </MeyShell>,
    );
    expect(off).not.toContain("mey-shell-ios-backing");
    const on = renderToStaticMarkup(
      <MeyShell element="sun" iosBacking>
        <p>Plated</p>
      </MeyShell>,
    );
    expect(on).toContain("mey-shell-ios-backing");
    expect(on).toContain("data-mey-ios-backing");
  });

  it("lets the element background override win over a passed node in a configured shell", () => {
    const config: MeyCustomizeConfig = {
      ...CONFIG,
      storageKey: "meymatrix-shell-lightning-test-v1",
      defaultElement: "lightning",
    };
    const html = renderToStaticMarkup(
      <MeyShell config={config} background={<div id="passed-background" />}>
        <p>Paper</p>
      </MeyShell>,
    );
    expect(html).not.toContain('id="passed-background"');
    expect(html).toContain("mey-lightning-stage");
  });
});

describe("MeyShell theme fallbacks", () => {
  it("neutral pack renders without a provider (identity-less is not an error)", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="neutral">
        <MeyButton>Neutral</MeyButton>
      </MeyShell>,
    );
    expect(html).toContain('data-mey-theme="neutral"');
    expect(html).toContain('data-element="sun"');
    expect(html).toContain("Neutral");
  });

  it("stamps data-mey-mode from the bound pack's canonical mode (light flips it)", () => {
    const light = renderToStaticMarkup(
      <MeyShell theme="paper">
        <p>Paper</p>
      </MeyShell>,
    );
    expect(light).toContain('data-mey-mode="light"');
    const dark = renderToStaticMarkup(
      <MeyShell theme="geist">
        <p>Geist</p>
      </MeyShell>,
    );
    expect(dark).toContain('data-mey-mode="dark"');
  });

  it("unknown theme falls back instead of stamping a bogus element", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="bogus-pack">
        <p>Hi</p>
      </MeyShell>,
    );
    expect(html).not.toContain('data-element="bogus-pack"');
    expect(html).toContain('data-element="sun"');
  });
});
