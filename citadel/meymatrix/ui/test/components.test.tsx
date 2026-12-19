import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyProvider } from "../src/provider/MeyProvider";
import { MeyButton } from "../src/components/MeyButton";
import { MeyCard } from "../src/components/MeyCard";
import { MeyEye } from "../src/eye/MeyEye";
import { MeyWordmark } from "../src/wordmark/MeyWordmark";
import { MeyTablet } from "../src/components/MeyTablet";
import { MeyGlyphCard } from "../src/components/MeyGlyphCard";
import { MeyDivider } from "../src/components/MeyDivider";
import { MeyCountdown } from "../src/components/MeyCountdown";
import { MeySkeleton } from "../src/feedback/MeySkeleton";
import { MeyError } from "../src/feedback/MeyError";
import { MeyEmpty } from "../src/feedback/MeyEmpty";
import { MeyMap } from "../src/map/MeyMap";
import { MeyMapLegend } from "../src/map/MeyMapLegend";

describe("MeyButton + MeyCard render", () => {
  it("self-scopes the generic fallback for shadow", () => {
    const html = renderToStaticMarkup(
      <MeyButton element="shadow" variant="outline" size="sm">
        Ember
      </MeyButton>,
    );
    expect(html).toContain("mey-button--outline");
    expect(html).toContain("mey-button--sm");
    expect(html).toContain('data-element="shadow"');
    // The look moved to CSS slots (mey-button.css) — no color utilities.
    expect(html).not.toContain("bg-background");
    expect(html).toContain('data-variant="outline"');
    expect(html).toContain("--primary:#1456f7");
    expect(html).toContain("--color-accent:#1456f7");
  });

  it("self-scopes the generic fallback card", () => {
    const html = renderToStaticMarkup(
      <MeyCard element="shadow" interactive>
        <span>hi</span>
      </MeyCard>,
    );
    expect(html).toContain("mey-card--shadow");
    // The frame moved to CSS slots (card.css) — no frame utilities.
    expect(html).not.toContain("p-[var(--card-pad,1.5rem)]");
    expect(html).toContain("data-mey-card");
    expect(html).toContain("--primary:#1456f7");
  });

  it("renders fire and sun through the canonical slotted pair", () => {
    const fire = renderToStaticMarkup(<MeyButton element="fire">Ember</MeyButton>);
    expect(fire).toContain("mey-button--default");
    expect(fire).toContain("--primary:#ffe600");
    const sun = renderToStaticMarkup(<MeyButton element="sun">Ember</MeyButton>);
    expect(sun).toContain('data-element="sun"');
    expect(sun).not.toContain("mey-button--avatar");
    expect(sun).toContain("--primary:#ff4400");
    const card = renderToStaticMarkup(
      <MeyCard element="fire" interactive>
        <span>hi</span>
      </MeyCard>,
    );
    expect(card).toContain("mey-card--agency");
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
    expect(html).toContain("mey-card--agency-frieze");
  });

  it("renders the lightning override set", () => {
    const button = renderToStaticMarkup(<MeyButton element="lightning">Enrol</MeyButton>);
    expect(button).toContain('data-element="lightning"');
    expect(button).not.toContain("mey-button--lightning");
    expect(button).toContain("mey-button--default");
    expect(button).toContain("--primary:#f9c440");
    expect(button).toContain('data-element="lightning"');

    const outline = renderToStaticMarkup(
      <MeyButton element="lightning" variant="outline" size="sm">
        Enrol
      </MeyButton>,
    );
    expect(outline).toContain("mey-button--outline");
    expect(outline).toContain("mey-button--sm");

    const anchor = renderToStaticMarkup(
      <MeyButton element="lightning" href="/enrol">
        Enrol
      </MeyButton>,
    );
    expect(anchor.startsWith("<a ")).toBe(true);
    expect(anchor).toContain('href="/enrol"');

    const card = renderToStaticMarkup(
      <MeyCard element="lightning" interactive>
        <span>hi</span>
      </MeyCard>,
    );
    expect(card).toContain("mey-card--lightning");
    expect(card).toContain("data-mey-card");
    expect(card).toContain('data-interactive="true"');
  });

  it("renders the lightning divider mark", () => {
    const html = renderToStaticMarkup(<MeyDivider element="lightning" />);
    expect(html).toContain("mey-divider--lightning");
    expect(html).toContain('data-mey-divider');
    expect(html).toContain('role="separator"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-mode="dark"');
    expect((html.match(/mey-divider__rule/g) ?? []).length).toBe(2);
    expect((html.match(/mey-divider__mark/g) ?? []).length).toBe(1);
  });

  it("renders destructive in each voice", () => {
    const fallback = renderToStaticMarkup(
      <MeyButton element="shadow" variant="destructive">
        Ember
      </MeyButton>,
    );
    // The look moved to CSS slots — no color utilities in the markup.
    expect(fallback).not.toContain("bg-destructive");
    expect(fallback).toContain('data-variant="destructive"');
    expect(fallback).toContain("mey-button--destructive");
    const fire = renderToStaticMarkup(
      <MeyButton element="fire" variant="destructive">
        Ember
      </MeyButton>,
    );
    expect(fire).not.toContain("mey-button--agency");
    expect(fire).toContain('data-variant="destructive"');
    const sun = renderToStaticMarkup(
      <MeyButton element="sun" variant="destructive">
        Ember
      </MeyButton>,
    );
    expect(sun).not.toContain("mey-button--avatar");
    expect(sun).toContain('data-variant="destructive"');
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

  it("renders the generic title with the element label in its accent", () => {
    const html = renderToStaticMarkup(<MeyWordmark element="earth" />);
    expect(html).toContain("mey-wordmark--generic");
    expect(html).toContain("data-wordmark-element=\"earth\"");
    expect(html).toContain("--mey-wordmark-accent:#cc00ff");
    expect(html).toContain(">Mey</span>");
    expect(html).toContain(">Foundry</span>");
  });

  it("keeps fire, sun and way on their custom titles", () => {
    for (const element of ["fire", "sun", "way"] as const) {
      const html = renderToStaticMarkup(<MeyWordmark element={element} />);
      expect(html).toContain(`data-wordmark-element="${element}"`);
      expect(html).not.toContain("mey-wordmark--generic");
    }
  });

  it("self-scopes the surfaces and countdown through the provider", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="water">
        <div>
          <MeyTablet>Tablet</MeyTablet>
          <MeyGlyphCard label="Glyph">Card</MeyGlyphCard>
          <MeyDivider />
          <MeyCountdown />
        </div>
      </MeyProvider>,
    );
    expect(html).toContain('data-mey-tablet');
    expect(html).toContain('data-mey-glyph-card');
    expect(html).toContain('data-mey-divider');
    expect(html).toContain("data-mey-countdown");
    expect((html.match(/data-element="water"/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(html).toContain("--color-accent:#0066ff");
  });

  it("throws for surfaces without element or provider", () => {
    expect(() => renderToStaticMarkup(<MeyTablet>Tablet</MeyTablet>)).toThrow();
    expect(() => renderToStaticMarkup(<MeyGlyphCard label="Glyph">Card</MeyGlyphCard>)).toThrow();
    expect(() => renderToStaticMarkup(<MeyDivider />)).toThrow();
    expect(() => renderToStaticMarkup(<MeyCountdown />)).toThrow();
  });

  it("tints loading and empty states with the accent, while errors stay destructive", () => {
    const skeleton = renderToStaticMarkup(<MeySkeleton element="air" width="66%" />);
    expect(skeleton).toContain("mey-skeleton");
    expect(skeleton).toContain("--color-accent:#22e06a");
    const empty = renderToStaticMarkup(<MeyEmpty element="air" title="Nothing" />);
    expect(empty).toContain("color:var(--color-accent)");
    const error = renderToStaticMarkup(<MeyError element="air" title="Failed" />);
    expect(error).toContain("border-destructive/40");
    expect(error).toContain('role="alert"');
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

  it("renders the map, its points and its legend index", () => {
    const points = [
      { id: "stage", label: "The Stage", kind: "stage" as const, lat: -33.8805, lon: 18.6332 },
      { id: "gate", label: "North Gate", kind: "gate" as const, lat: -33.8800, lon: 18.6330, href: "/gates" },
    ];
    const zones = [
      {
        id: "grounds",
        label: "The Grounds",
        kind: "venue" as const,
        ring: [
          [18.6325, -33.8815],
          [18.6340, -33.8815],
          [18.6340, -33.8795],
          [18.6325, -33.8795],
        ] as [number, number][],
      },
    ];
    const map = renderToStaticMarkup(
      <MeyMap element="sun" label="Bellville grounds" points={points} zones={zones} />,
    );
    expect(map).toContain("data-mey-map");
    expect(map).toContain("--primary:#ff4400");
    expect(map).toContain("<title");
    expect(map).toContain("Bellville grounds");
    expect(map).toContain("The Stage");
    expect(map).toContain("The Grounds");
    expect(map).toContain("/gates");
    // Attribution is opt-in for basemap-less maps.
    expect(map).not.toContain("OpenStreetMap");

    const legend = renderToStaticMarkup(
      <MeyMapLegend element="sun" points={points} zones={zones} />,
    );
    expect(legend).toContain("data-mey-map-legend");
    expect(legend).toContain("The Stage");
    expect(legend).toContain("The Grounds");
  });
});
