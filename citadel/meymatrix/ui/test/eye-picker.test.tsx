import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyEyePicker } from "../src/eye/MeyEyePicker";
import { MeyProvider } from "../src/provider/MeyProvider";
import type { MeyGatewayElement } from "../src/gateway";

const EYES: MeyGatewayElement[] = ["sun", "earth", "cross"];

describe("MeyEyePicker", () => {
  it("renders one static eye per offered eye", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEyePicker eyes={EYES} label="Marks" />
      </MeyProvider>,
    );
    expect(html).toContain("data-mey-eye-picker");
    expect(html.match(/<svg/g)?.length).toBe(EYES.length);
    for (const label of ["Sun", "Earth", "Cross"]) expect(html).toContain(`aria-label="${label}"`);
  });

  it("marks selection and voices the ring with the element accent", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEyePicker eyes={EYES} value={["earth"]} label="Marks" />
      </MeyProvider>,
    );
    expect(html).toContain('data-selected="true"');
    expect(html).toContain("--eye-picker-accent:#ff4400");
  });

  it("hands every eye a definite frame width (no 1px collapse)", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEyePicker eyes={EYES} label="Marks" />
      </MeyProvider>,
    );
    const widths = [...html.matchAll(/mey-eye-picker__eye" style="width:([\d.]+)px[;"]/g)].map(
      (m) => Number(m[1]),
    );
    expect(widths.length).toBe(EYES.length);
    for (const w of widths) expect(w).toBeGreaterThan(33);
  });

  it("single mode renders a radiogroup", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEyePicker single eyes={EYES} value={["sun"]} label="Bonus eye" />
      </MeyProvider>,
    );
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('role="radio"');
  });

  it("resolves the element from the provider when no prop is passed", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyEyePicker eyes={EYES} value={["sun"]} label="Marks" />
      </MeyProvider>,
    );
    expect(html).toContain('data-element="water"');
    expect(html).toContain("--color-accent:#0066ff");
    // Per-eye ring accent is each eye's own accent, not the provider's.
    expect(html).toContain("--eye-picker-accent:#ff4400");
  });
});
