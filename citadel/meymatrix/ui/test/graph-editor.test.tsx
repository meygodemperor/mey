import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyGraphEditor } from "../src/tree/MeyGraphEditor";

const SAMPLE = {
  nodes: [
    { id: "a", kind: "completed" as const, label: "Done thing", eye: "sun" as const, description: "Finished it", x: 30, y: 40 },
    { id: "b", kind: "upcoming" as const, label: "Next thing", eye: "water" as const, x: 65, y: 60 },
    { id: "c", kind: "mystery" as const, label: "Unknown", x: 80, y: 25 },
  ],
  edges: [{ from: "a", to: "b" }],
};

describe("MeyGraphEditor", () => {
  it("renders block kinds with eye, title, and description", () => {
    const html = renderToStaticMarkup(<MeyGraphEditor defaultValue={SAMPLE} />);
    expect(html).toContain("data-mey-graph-editor");
    expect(html).toContain("Done thing");
    // No kind word inside the card (the border carries the type), and
    // the description stays hidden until the card is selected (expanded).
    expect(html).not.toContain("mey-graph-editor__block-kind");
    expect(html).not.toContain("Finished it");
    expect(html).toContain("Next thing");
    expect(html).toContain("mey-graph-editor__block--upcoming");
    expect(html).toContain("mey-graph-editor__block--mystery");
    expect(html).toContain("mey-eye");
    // Mystery blocks ask their question until they have content.
    expect(html).toContain("?");
  });

  it("renders the three palette buttons for the block kinds", () => {
    const html = renderToStaticMarkup(<MeyGraphEditor defaultValue={SAMPLE} />);
    expect(html).toContain('aria-label="Add completed block"');
    expect(html).toContain('aria-label="Add upcoming block"');
    expect(html).toContain('aria-label="Add mystery block"');
  });

  it("hides the palette when showPalette is false", () => {
    const html = renderToStaticMarkup(<MeyGraphEditor defaultValue={SAMPLE} showPalette={false} />);
    expect(html).not.toContain('aria-label="Add completed block"');
  });

  it("renders empty with no nodes", () => {
    const html = renderToStaticMarkup(<MeyGraphEditor />);
    expect(html).toContain("data-mey-graph-editor");
    expect(html).not.toContain("mey-graph-editor__block--upcoming");
  });
});
