import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyBackground } from "../src/background/MeyBackground";
import { MeyCard } from "../src/components/MeyCard";
import { MeyDockNav } from "../src/nav/MeyDockNav";
import { MeyProvider } from "../src/provider/MeyProvider";

describe("MeyBackground layers", () => {
  it("renders requested layer divs and nothing extra by default", () => {
    const withLayers = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyBackground layers={["rays", "confetti", "aurora", "grain"]} />
      </MeyProvider>,
    );
    expect(withLayers).toContain('data-mey-layer="rays"');
    expect(withLayers).toContain('data-mey-layer="confetti"');
    expect(withLayers).toContain('data-mey-layer="aurora"');
    expect(withLayers).toContain('data-mey-layer="grain"');
    const plain = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyBackground />
      </MeyProvider>,
    );
    expect(plain).not.toContain("data-mey-layer");
  });
});

describe("MeyCard flow", () => {
  it("emits data-flow only when flow is set", () => {
    const flowing = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyCard flow>Hi</MeyCard>
      </MeyProvider>,
    );
    expect(flowing).toContain('data-flow="true"');
    const still = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyCard>Hi</MeyCard>
      </MeyProvider>,
    );
    expect(still).not.toContain("data-flow");
  });
});

describe("MeyDockNav", () => {
  it("renders links with aria-current on the active href", () => {
    const html = renderToStaticMarkup(
      <MeyDockNav
        activeHref="/lines"
        items={[
          { label: "Atlas", href: "/", element: "sun" },
          { label: "Lines", href: "/lines", element: "fire" },
        ]}
      />,
    );
    expect(html).toContain("data-mey-docknav");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/lines"');
  });
});

import { MeyTable } from "../src/components/MeyTable";

describe("MeyTable", () => {
  it("renders caption, headers, and aligned cells", () => {
    const html = renderToStaticMarkup(
      <MeyTable
        caption="Plans"
        columns={[
          { key: "feat", label: "Feature" },
          { key: "pro", label: "Pro", align: "center" },
        ]}
        rows={[{ feat: "Deployments", pro: "Included" }]}
      />,
    );
    expect(html).toContain("data-mey-table");
    expect(html).toContain("Plans");
    expect(html).toContain("Included");
    expect(html).toContain('data-align="center"');
  });
});
