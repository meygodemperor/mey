import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeyInput } from "../src/controls/MeyInput";
import { MeyLabel } from "../src/controls/MeyLabel";
import { MeyTabs, MeyTabsList, MeyTabsTrigger } from "../src/controls/MeyTabs";
import { MeyTheme } from "../src/brand/MeyTheme";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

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
