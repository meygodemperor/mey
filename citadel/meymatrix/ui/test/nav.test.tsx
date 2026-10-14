import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyProvider } from "../src/provider/MeyProvider";
import { MeyAxialNav, axialNavOrder, axialNavCenter } from "../src/nav/MeyAxialNav";

describe("axialNavOrder", () => {
  it("seats sun by default: abyss earth fire SUN water air sky", () => {
    expect(axialNavOrder("sun")).toEqual(["abyss", "earth", "fire", "sun", "water", "air", "sky"]);
    expect(axialNavCenter("sun")).toBe("sun");
  });

  it("seats lightning with partners: abyss cross wheel LIGHTNING tree shadow sky", () => {
    expect(axialNavOrder("lightning")).toEqual(["abyss", "cross", "wheel", "lightning", "tree", "shadow", "sky"]);
    expect(axialNavCenter("lightning")).toBe("lightning");
  });

  it("swaps a selection with the center", () => {
    expect(axialNavOrder("sun", "fire")).toEqual(["abyss", "earth", "sun", "fire", "water", "air", "sky"]);
    expect(axialNavOrder("lightning", "tree")).toEqual(["abyss", "cross", "wheel", "tree", "lightning", "shadow", "sky"]);
  });

  it("leaves the row unchanged for center, null, or unknown selections", () => {
    expect(axialNavOrder("sun", "sun")).toEqual(axialNavOrder("sun"));
    expect(axialNavOrder("sun", null)).toEqual(axialNavOrder("sun"));
    expect(axialNavOrder("sun", undefined)).toEqual(axialNavOrder("sun"));
    expect(axialNavOrder("sun", "void" as never)).toEqual(axialNavOrder("sun"));
  });
});

describe("MeyAxialNav render", () => {
  it("renders seven items with a labelless enthroned center", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="shadow">
        <MeyAxialNav origin="sun" />
      </MeyProvider>,
    );
    expect(html).toContain("mey-axial-nav--shadow");
    expect(html).toContain('data-origin="sun"');
    // flank labels visible in markup
    for (const label of ["Abyss", "Earth", "Fire", "Water", "Air", "Sky"]) {
      expect(html).toContain(label);
    }
    // center has no visible text — aria only
    expect(html).toContain('aria-label="Sun"');
    // seven links total
    expect((html.match(/mey-nav-item/g) ?? []).length).toBeGreaterThanOrEqual(7);
  });

  it("marks positional hooks for override targeting", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="fire">
        <MeyAxialNav origin="lightning" />
      </MeyProvider>,
    );
    expect(html).toContain("mey-nav-item--flank-left");
    expect(html).toContain("mey-nav-item--flank-right");
    expect(html).toContain("mey-nav-item--center");
    expect(html).toContain('data-origin="lightning"');
  });

  it("renders anchors for hrefs, buttons otherwise", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyAxialNav origin="sun" hrefs={{ fire: "/fire" }} />
      </MeyProvider>,
    );
    expect(html).toContain('href="/fire"');
    expect(html).toContain("<button");
  });

  it("renders the rightSlot at the row end", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="shadow">
        <MeyAxialNav origin="sun" rightSlot={<span id="slot">toggle</span>} />
      </MeyProvider>,
    );
    expect(html).toContain("mey-nav-right-slot");
    expect(html).toContain("toggle");
  });

  it("throws without element or provider — never guesses", () => {
    expect(() => renderToStaticMarkup(<MeyAxialNav origin="sun" />)).toThrow();
  });

  it("uses god-shrine-exact geometry: slots, fluid eyes, breaching center", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="shadow">
        <MeyAxialNav origin="sun" />
      </MeyProvider>,
    );
    expect(html).toContain("block w-6 sm:w-7");
    expect(html).toContain("relative block h-8 w-20 shrink-0 sm:w-[104px]");
    expect(html).toContain("sm:w-[120px]");
  });

  it("voices the bar background and font from the theme", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="fire">
        <MeyAxialNav origin="sun" />
      </MeyProvider>,
    );
    expect(html).toContain("Rajdhani");
    expect(html).toContain("rgba(42, 32, 3, 0.78)");
  });
});
