import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyAxialFloatingActionCarousel } from "../src/carousel/MeyAxialFloatingActionCarousel";

describe("MeyAxialFloatingActionCarousel", () => {
  it("opens closed, with the selected eye on the floating button", () => {
    const html = renderToStaticMarkup(
      <MeyAxialFloatingActionCarousel origin="sun" defaultValue={1} />,
    );
    expect(html).toContain("mey-fab");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-label="Choose an element: Sky"');
    expect(html).not.toContain('role="dialog"');
    expect(html).toContain('data-element="sky"');
  });

  it("opens the carousel above the button with defaultOpen", () => {
    const html = renderToStaticMarkup(
      <MeyAxialFloatingActionCarousel origin="gateway" defaultOpen />,
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("Element carousel");
    expect(html).toContain(">wheel<");
  });

  it("accepts explicit elements and controlled values", () => {
    const html = renderToStaticMarkup(
      <MeyAxialFloatingActionCarousel
        origin={null}
        elements={["fire", "water"]}
        value={1}
        open
      />,
    );
    expect(html).toContain('data-element="water"');
    expect(html).toContain('aria-label="Choose an element: Water"');
  });

  it("honours controlled open=false even when defaultOpen is set", () => {
    const html = renderToStaticMarkup(
      <MeyAxialFloatingActionCarousel origin="sun" defaultOpen open={false} />,
    );
    expect(html).not.toContain('role="dialog"');
    expect(html).toContain('aria-expanded="false"');
  });

  it("keeps each instance's selected eye local", () => {
    const html = renderToStaticMarkup(
      <>
        <MeyAxialFloatingActionCarousel origin="sun" defaultValue={0} inline />
        <MeyAxialFloatingActionCarousel origin="sun" defaultValue={1} inline />
      </>,
    );
    expect(html).toContain('data-mey-fab="true" data-element="sun"');
    expect(html).toContain('data-mey-fab="true" data-element="sky"');
  });

  it("switches to in-flow preview mode", () => {
    const html = renderToStaticMarkup(
      <MeyAxialFloatingActionCarousel inline origin="sun" />,
    );
    expect(html).toContain('data-inline="true"');
    expect(html).toContain("mey-fab--inline");
  });

  it("throws for an empty or unresolved seating", () => {
    expect(() =>
      renderToStaticMarkup(<MeyAxialFloatingActionCarousel elements={[]} />),
    ).toThrow(/must not be empty/);
    expect(() =>
      renderToStaticMarkup(<MeyAxialFloatingActionCarousel origin={null} />),
    ).toThrow(/MeyAxialFloatingActionCarousel: origin is null/);
  });
});
