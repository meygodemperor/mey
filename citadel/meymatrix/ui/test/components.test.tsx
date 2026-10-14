import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyProvider } from "../src/provider/MeyProvider";
import { MeyButton } from "../src/components/MeyButton";
import { MeyCard } from "../src/components/MeyCard";
import { MeyEye } from "../src/eye/MeyEye";

describe("MeyButton + MeyCard render", () => {
  it("renders the generic fallback for shadow — no theme tint", () => {
    const html = renderToStaticMarkup(
      <MeyButton element="shadow" variant="outline" size="sm">
        Ember
      </MeyButton>,
    );
    expect(html).toContain("mey-button--outline");
    expect(html).toContain("mey-button--sm");
    expect(html).toContain('data-element="shadow"');
    expect(html).toContain("bg-background");
    expect(html).not.toContain("--primary");
    expect(html).not.toContain("#ff6600");
  });

  it("renders the generic fallback card — no theme tint", () => {
    const html = renderToStaticMarkup(
      <MeyCard element="shadow" interactive>
        <span>hi</span>
      </MeyCard>,
    );
    expect(html).toContain("mey-card--shadow");
    expect(html).toContain("p-[var(--card-pad,1.5rem)]");
    expect(html).not.toContain("--primary");
  });

  it("renders fire and sun overrides with their tokens self-spread", () => {
    const fire = renderToStaticMarkup(<MeyButton element="fire">Ember</MeyButton>);
    expect(fire).toContain("mey-button--fire");
    expect(fire).toContain("--primary:#FFE600");
    const sun = renderToStaticMarkup(<MeyButton element="sun">Ember</MeyButton>);
    expect(sun).toContain("mey-button--sun");
    expect(sun).toContain("--primary:#ff0606");
    const card = renderToStaticMarkup(
      <MeyCard element="fire" interactive>
        <span>hi</span>
      </MeyCard>,
    );
    expect(card).toContain("mey-card--fire");
    expect(card).toContain('data-interactive="true"');
  });

  it("renders the cult frieze on fire cards", () => {
    const html = renderToStaticMarkup(
      <MeyCard element="fire">
        <span>hi</span>
      </MeyCard>,
    );
    expect(html).toContain("𓂀");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("mey-card--fire-frieze");
  });

  it("renders destructive in each voice", () => {
    const fallback = renderToStaticMarkup(
      <MeyButton element="shadow" variant="destructive">
        Ember
      </MeyButton>,
    );
    expect(fallback).toContain("bg-destructive");
    expect(fallback).toContain("mey-button--destructive");
    const fire = renderToStaticMarkup(
      <MeyButton element="fire" variant="destructive">
        Ember
      </MeyButton>,
    );
    expect(fire).toContain("mey-button--fire");
    expect(fire).toContain('data-variant="destructive"');
    const sun = renderToStaticMarkup(
      <MeyButton element="sun" variant="destructive">
        Ember
      </MeyButton>,
    );
    expect(sun).toContain("mey-button--sun");
    expect(sun).toContain('data-variant="destructive"');
  });

  it("resolves the element from MeyProvider", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyCard>hi</MeyCard>
      </MeyProvider>,
    );
    expect(html).toContain('data-element="sun"');
    expect(html).toContain("mey-card--sun");
  });

  it("renders an anchor when href is provided", () => {
    const html = renderToStaticMarkup(
      <MeyButton element="shadow" href="/docs">
        Ember
      </MeyButton>,
    );
    expect(html.startsWith("<a ")).toBe(true);
    expect(html).toContain('href="/docs"');
  });

  it("throws without element or provider — never guesses", () => {
    expect(() => renderToStaticMarkup(<MeyButton>Ember</MeyButton>)).toThrow();
    expect(() => renderToStaticMarkup(<MeyCard>hi</MeyCard>)).toThrow();
  });

  it("sizes eyes responsively through --eye-w vars", () => {
    const html = renderToStaticMarkup(<MeyEye element="sun" size={{ base: 28, sm: 32 }} />);
    expect(html).toContain("mey-eye");
    expect(html).toContain("--eye-w:");
    expect(html).toContain("--eye-w-sm:");
    const fixed = renderToStaticMarkup(<MeyEye element="sun" size={140} />);
    expect(fixed).toContain("mey-eye");
    expect(fixed).not.toContain("--eye-w-sm");
  });
});
