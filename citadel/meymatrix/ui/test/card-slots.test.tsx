import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeyCard } from "../src/components/MeyCard";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("slotted MeyCard (phase 2 pilot)", () => {
  it("renders the data contract and legacy re-skin class", () => {
    const html = renderToStaticMarkup(
      <MeyCard element="shadow" interactive>
        <span>hi</span>
      </MeyCard>,
    );
    expect(html).toContain("data-mey-card");
    expect(html).toContain('data-interactive="true"');
    expect(html).toContain("mey-card--shadow");
  });

  it("owns the look in CSS — no frame utilities in the markup", () => {
    const html = renderToStaticMarkup(<MeyCard element="water">x</MeyCard>);
    for (const utility of ["bg-card", "rounded-[", "p-[var(--card-pad", "shadow-sm", "hover:border-primary"]) {
      expect(html).not.toContain(utility);
    }
  });

  it("keeps the fire frieze fork and routes the rest through the one card", () => {
    expect(renderToStaticMarkup(<MeyCard element="fire">x</MeyCard>)).toContain("mey-card--agency");
    expect(renderToStaticMarkup(<MeyCard element="sun">x</MeyCard>)).toContain("mey-card--sun");
    expect(renderToStaticMarkup(<MeyCard element="lightning">x</MeyCard>)).toContain("mey-card--lightning");
  });

  it("publishes its slot contract in the stylesheet", () => {
    const css = read("../src/components/card.css");
    for (const slot of [
      "--mey-card-bg",
      "--mey-card-ink",
      "--mey-card-line",
      "--mey-card-line-hover",
      "--mey-card-radius",
      "--mey-card-pad",
      "--mey-card-shadow",
    ]) {
      expect(css).toContain(`${slot}:`);
    }
    expect(css).toContain("@layer components");
  });
});
