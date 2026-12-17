import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeyButton } from "../src/components/MeyButton";
import { MeyShell } from "../src/shell/MeyShell";
import { isMeyL2Token } from "../src/tokens";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("slotted MeyButton (phase 2 pilot)", () => {
  it("renders the data contract and legacy re-skin classes", () => {
    const html = renderToStaticMarkup(
      <MeyButton element="shadow" variant="outline" size="sm">
        Save
      </MeyButton>,
    );
    expect(html).toContain("data-mey-button");
    expect(html).toContain('data-variant="outline"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain("mey-button--outline");
    expect(html).toContain("mey-button--sm");
  });

  it("owns the look in CSS — no color utilities in the markup", () => {
    const html = renderToStaticMarkup(<MeyButton element="water">Flow</MeyButton>);
    for (const utility of ["bg-primary", "text-primary-foreground", "bg-destructive", "bg-secondary", "bg-background", "text-primary "]) {
      expect(html).not.toContain(utility);
    }
  });

  it("renders every element through the one canonical button (cutover)", () => {
    for (const element of ["fire", "sun", "lightning"] as const) {
      const html = renderToStaticMarkup(<MeyButton element={element}>Bolt</MeyButton>);
      expect(html).toContain('data-element="' + element + '"');
      expect(html).not.toContain("mey-button--agency");
      expect(html).not.toContain("mey-button--avatar");
      expect(html).not.toContain("mey-button--lightning");
    }
  });

  it("declares the cascade layer order before Tailwind preflight can win it", () => {
    // Regression: without the declaration, `base` (preflight button reset)
    // sorts after `components` and transparent <button> backgrounds win.
    for (const file of ["../src/components/mey-button.css", "../src/components/card.css"]) {
      expect(read(file)).toContain("@layer theme, base, components, utilities;");
    }
  });

  it("publishes its slot contract in the stylesheet", () => {
    const css = read("../src/components/mey-button.css");
    for (const slot of [
      "--mey-button-bg",
      "--mey-button-ink",
      "--mey-button-hover-bg",
      "--mey-button-line",
      "--mey-button-radius",
      "--mey-button-tracking",
    ]) {
      expect(css).toContain(`${slot}:`);
    }
    expect(css).toContain("@layer components");
  });
});

describe("theme voices differentiate the slotted button", () => {
  it("the shell emits the theme scope", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="porcelain">
        <MeyButton>Press</MeyButton>
      </MeyShell>,
    );
    expect(html).toContain('data-mey-theme="porcelain"');
    expect(html).toContain('data-element="sun"');
    expect(html).toContain("data-mey-button");
  });

  it("porcelain voice: comic press in CSS, no component fork", () => {
    const css = read("../src/themes/porcelain/theme.css");
    expect(css).toContain('[data-mey-theme="porcelain"] [data-mey-button]');
    expect(css).toContain("box-shadow: 4px 4px 0");
    expect(css).toContain(":active");
  });

  it("brutal voice: flat tracked uppercase in CSS", () => {
    const css = read("../src/themes/brutal/theme.css");
    expect(css).toContain("text-transform: uppercase");
    expect(css).toContain("--mey-button-tracking: 0.08em");
  });

  it("theme packs only declare allowed L2 tokens (plus component slots)", () => {
    for (const file of ["../src/themes/porcelain/theme.css", "../src/themes/brutal/theme.css", "../src/themes/paper/theme.css", "../src/themes/signal/theme.css", "../src/themes/way/theme.css"]) {
      const css = read(file);
      // Declarations only — `--name:` — not comment references like "--avatar".
      const declared = [...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]);
      for (const name of new Set(declared)) {
        const allowed =
          isMeyL2Token(name) ||
          name.startsWith("--mey-button") ||
          name.startsWith("--mey-card") ||
          name.startsWith("--mey-label") ||
          name.startsWith("--mey-control") ||
          name.startsWith("--mey-tabs") ||
          name.startsWith("--mey-table") ||
          name.startsWith("--mey-nav");
        expect(allowed, `${name} in ${file} is not in the schema`).toBe(true);
      }
    }
  });
});
