import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyGraphCanvas } from "../src/tree/MeyGraphCanvas";
import { MeyProvider } from "../src/provider/MeyProvider";

describe("MeyGraphCanvas edges", () => {
  it("centers the edges svg on the world origin via viewBox", () => {
    // Regression (loop round 3): the 4000x4000 edges svg is CSS-centered on
    // the world origin, but without a matching viewBox the paths (drawn
    // around 0,0) render 2000px up-left — edges invisible, nodes fine.
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
      <MeyGraphCanvas
        nodes={[
          { id: "a", x: 0, y: 0, label: "A" },
          { id: "b", x: 120, y: 40, label: "B" },
        ]}
        edges={[{ id: "e1", from: "a", to: "b" }]}
        label="Demo graph"
      />
      </MeyProvider>,
    );
    expect(html).toContain('viewBox="-2000 -2000 4000 4000"');
    expect(html).toContain("mey-graph-canvas__edge");
  });
});
