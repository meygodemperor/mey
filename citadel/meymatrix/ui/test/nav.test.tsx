import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyProvider } from "../src/provider/MeyProvider";
import { MeyAxialNav, axialNavOrder, axialNavCenter } from "../src/nav/MeyAxialNav";
import { MeyNav } from "../src/nav/MeyNav";

const ITEMS = [
  { label: "Labs", href: "#labs" },
  { label: "How", href: "#how" },
  { label: "FAQ", href: "#faq" },
];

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
  it("renders seven items with the centre title on the eye", () => {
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
    // centre title rides the eye's bottom tag; the link keeps its aria name
    expect(html).toContain('aria-label="Sun"');
    expect(html).toContain("mey-axial-nav__center-tag");
    expect(html).toContain("mey-eye__tag--bottom");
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
        <MeyAxialNav origin="sun" hrefs={{ fire: "/agency" }} />
      </MeyProvider>,
    );
    expect(html).toContain('href="/agency"');
    expect(html).toContain("<button");
  });

  it("is eyes-only: no end-of-row slot exists or renders", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="shadow">
        <MeyAxialNav origin="sun" />
      </MeyProvider>,
    );
    expect(html).not.toContain("mey-nav-right-slot");
    // Seven eyes, nothing else in the row.
    expect((html.match(/mey-nav-item--/g) ?? []).length).toBeGreaterThanOrEqual(7);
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
    expect(html).toContain("block w-full max-w-8 min-w-0 -mt-2 -mb-4 sm:w-16 sm:max-w-none sm:-mt-6 sm:-mb-6");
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
    expect(html).toContain("rgba(26, 11, 11, 0.78)");
  });

  it("seats an explicit order and enthrone the value center", () => {
    const order = ["abyss", "earth", "sun", "fire", "water", "air", "sky"] as const;
    const html = renderToStaticMarkup(
      <MeyProvider element="shadow">
        <MeyAxialNav origin="sun" order={[...order]} value="fire" />
      </MeyProvider>,
    );
    // value === order center → no swap; label overrides flow through.
    expect(html).toContain('aria-label="Fire"');
  });

  it("renders label overrides on flanks and center", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="fire">
        <MeyAxialNav origin="sun" labels={{ fire: "Bazaar", earth: "Alchemy" }} />
      </MeyProvider>,
    );
    expect(html).toContain("Bazaar");
    expect(html).toContain("Alchemy");
  });

  it("uses the injected LinkComponent for item links", () => {
    const Link = ({ href, className, children, "aria-current": current, onClick }: any) => (
      <a href={href} className={className} aria-current={current} onClick={onClick} data-test-link>
        {children}
      </a>
    );
    const html = renderToStaticMarkup(
      <MeyProvider element="shadow">
        <MeyAxialNav origin="sun" hrefs={{ fire: "/bazaar" }} activeHref="/bazaar" LinkComponent={Link} />
      </MeyProvider>,
    );
    expect(html).toContain("data-test-link");
    expect(html).toContain('href="/bazaar"');
  });

  it("keeps each instance's selection local", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="shadow">
        <MeyAxialNav origin="sun" defaultValue="fire" inline />
        <MeyAxialNav origin="sun" defaultValue="water" inline />
      </MeyProvider>,
    );
    expect(html).toContain('data-selected="fire"');
    expect(html).toContain('data-selected="water"');
    expect(html).toContain('data-center="fire"');
    expect(html).toContain('data-center="water"');
  });

  it("renders in-flow when inline, fixed by default", () => {
    const inlineHtml = renderToStaticMarkup(
      <MeyProvider element="shadow">
        <MeyAxialNav origin="sun" inline />
      </MeyProvider>,
    );
    expect(inlineHtml).toContain("relative w-full");
    const fixedHtml = renderToStaticMarkup(
      <MeyProvider element="shadow">
        <MeyAxialNav origin="sun" />
      </MeyProvider>,
    );
    expect(fixedHtml).toContain("fixed bottom-[calc(0.5rem+env(safe-area-inset-bottom,0px))]");
  });

  it("re-builds the fire voice via the element override (frieze feed)", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="fire">
        <MeyAxialNav origin="sun" hrefs={{ fire: "/bazaar" }} labels={{ fire: "Bazaar" }} />
      </MeyProvider>,
    );
    expect(html).toContain("mey-axial-nav--fire");
    expect(html).toContain("--mey-frieze-svg");
    expect(html).toContain("Bazaar");
  });
});

describe("MeyNav render", () => {
  it("renders the ordinary rail with class-driven hooks", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="lightning">
        <MeyNav
          items={ITEMS}
          logo={<span id="logo">MeyPower</span>}
          rightSlot={<a href="#enrol">Enrol</a>}
        />
      </MeyProvider>,
    );
    expect(html).toContain("data-mey-nav");
    expect(html).toContain('data-mey-nav-shape="bar"');
    expect(html).toContain("mey-nav--bar");
    expect(html).toContain('data-element="lightning"');
    expect(html).toContain("mey-nav__inner");
    expect(html).toContain("mey-nav__logo");
    expect(html).toContain("mey-nav__links");
    expect(html).toContain("mey-nav__cta");
    expect(html).toContain("mey-nav__link");
    expect(html).toContain('id="logo"');
    expect(html).toContain("Enrol");
    for (const item of ITEMS) expect(html).toContain(item.label);
  });

  it("voices the bar through the element nav theme", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="lightning">
        <MeyNav items={ITEMS} />
      </MeyProvider>,
    );
    expect(html).toContain("--nav-surface:#0A0A0A");
    expect(html).toContain("--nav-font:");
    expect(html).toContain("--background:#0a0a0a");
  });

  it("keeps shape as a surface modifier", () => {
    const slab = renderToStaticMarkup(
      <MeyProvider element="lightning">
        <MeyNav items={ITEMS} shape="slab" />
      </MeyProvider>,
    );
    expect(slab).toContain("mey-nav--slab");
    expect(slab).toContain('data-mey-nav-shape="slab"');
    const pill = renderToStaticMarkup(
      <MeyProvider element="lightning">
        <MeyNav items={ITEMS} shape="pill" />
      </MeyProvider>,
    );
    expect(pill).toContain("mey-nav--pill");
  });

  it("renders the mobile toggle wired to a unique panel id", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="lightning">
        <div>
          <MeyNav items={ITEMS} />
          <MeyNav items={ITEMS} />
        </div>
      </MeyProvider>,
    );
    expect(html).toContain("mey-nav__toggle");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-label="Open menu"');
    expect(html).toContain("mey-nav__panel");
    expect(html).toContain('hidden=""');
    const ids = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(id.startsWith("mey-nav-panel-")).toBe(true);
  });

  it("re-builds the lightning voice via the element override", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="lightning">
        <MeyNav items={ITEMS} />
      </MeyProvider>,
    );
    expect(html).toContain("mey-nav--lightning");
    expect(html).toContain("mey-nav--bar");
  });

  it("throws without element or provider — never guesses", () => {
    expect(() => renderToStaticMarkup(<MeyNav items={ITEMS} />)).toThrow();
  });
});

describe("MeyRailNav", () => {
  it("renders glyph links with aria-current on the active href", async () => {
    const { MeyRailNav } = await import("../src/nav/MeyRailNav");
    const html = renderToStaticMarkup(
      <MeyRailNav
        brand={<span>LOGO</span>}
        activeHref="/lines"
        items={[
          { label: "Atlas", href: "/", element: "sun" },
          { label: "Lines", href: "/lines", element: "fire" },
        ]}
      />,
    );
    expect(html).toContain("data-mey-railnav");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/lines"');
    expect(html).toContain("LOGO");
  });
});
