import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeyInput } from "../src/controls/MeyInput";
import { MeyLabel } from "../src/controls/MeyLabel";
import { MeyTabs, MeyTabsList, MeyTabsTrigger } from "../src/controls/MeyTabs";
import { MeyTheme } from "../src/brand/MeyTheme";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("label/control shadow slots (round 17)", () => {
  it("controls.css declares the surface slots with neutral defaults and consumes them", () => {
    const css = read("../src/controls/controls.css");
    // Label surface slots — defaults are the kicker plate (ink pill,
    // hard accent shadow), the login eyebrow voice made default.
    expect(css).toContain("--mey-label-bg: var(--mey-text, #1a0b0b);");
    expect(css).toContain("--mey-label-border: 2px solid var(--mey-text, #1a0b0b);");
    expect(css).toContain("--mey-label-radius: 0.375rem;");
    expect(css).toContain("--mey-label-shadow: 3px 3px 0 var(--mey-accent, var(--color-accent, #ff4400));");
    expect(css).toContain("--mey-label-padding: 0.25rem 0.7rem;");
    expect(css).toContain("--mey-label-width: fit-content;");
    expect(css).toContain("background: var(--mey-label-bg, transparent);");
    expect(css).toContain("border: var(--mey-label-border, none);");
    expect(css).toContain("box-shadow: var(--mey-label-shadow, none);");
    expect(css).toContain("padding: var(--mey-label-padding, 0);");
    expect(css).toContain("width: var(--mey-label-width, auto);");
    // Control shadow slots — resting + focus composite.
    expect(css).toContain("--mey-control-shadow: none;");
    expect(css).toContain("box-shadow: var(--mey-control-shadow, none);");
    expect(css).toContain("--mey-control-shadow-focus:");
    expect(css).toContain("box-shadow: var(--mey-control-shadow-focus,");
  });

  it("flare voices label plates and control shadows through the slots, not direct props", () => {
    const css = read("../src/themes/flare/theme.css");
    expect(css).toContain("--mey-label-bg: var(--mey-text);");
    expect(css).toContain("--mey-label-border: 2px solid var(--mey-text);");
    expect(css).toContain("--mey-label-radius: 999px;");
    expect(css).toContain("--mey-label-shadow: 2px 2px 0 rgba(26, 11, 11, 0.9);");
    expect(css).toContain("--mey-label-padding: 0.22em 0.6em;");
    expect(css).toContain("--mey-label-width: fit-content;");
    expect(css).toContain("--mey-control-shadow: 3px 3px 0 rgba(26, 11, 11, 0.9);");
    expect(css).toContain("--mey-control-shadow-focus: 3px 3px 0 rgba(26, 11, 11, 0.9),");
    // Direct-prop absence on .mey-label/.mey-input is pinned by the
    // pack_check warningCount 0 test in mcp-server.test.ts (round 17).
  });
});

describe("porcelain controls voice (cutover)", () => {
  it("the pack carries the comic control rules under theme scope", () => {
    const css = read("../src/themes/porcelain/theme.css");
    expect(css).toContain('[data-mey-theme="porcelain"] .mey-input');
    expect(css).toContain('[data-mey-theme="porcelain"] .mey-label::before');
    expect(css).toContain('[data-mey-theme="porcelain"] .mey-tabs .mey-tabs__trigger');
    expect(css).toContain('[data-mey-theme="porcelain"] [data-mey-action-button]');
    expect(css).not.toContain("mey-sun");
  });

  it("canonical controls render for sun without the deleted fork class", () => {
    const input = renderToStaticMarkup(
      <MeyTheme theme="porcelain">
        <MeyInput aria-label="Amount" />
      </MeyTheme>,
    );
    expect(input).toContain('data-element="sun"');
    expect(input).not.toContain("mey-sun");

    const label = renderToStaticMarkup(
      <MeyTheme theme="porcelain">
        <MeyLabel>Amount</MeyLabel>
      </MeyTheme>,
    );
    expect(label).not.toContain("mey-sun");

    const tabs = renderToStaticMarkup(
      <MeyTheme theme="porcelain">
        <MeyTabs defaultValue="a">
          <MeyTabsList>
            <MeyTabsTrigger value="a">A</MeyTabsTrigger>
          </MeyTabsList>
        </MeyTabs>
      </MeyTheme>,
    );
    expect(tabs).toContain('data-element="sun"');
    expect(tabs).not.toContain("mey-sun");
  });
});
