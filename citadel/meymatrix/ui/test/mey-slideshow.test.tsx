import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeySlideshow } from "../src/components/MeySlideshow";
import { MeySlideshowShell } from "../src/components/MeySlideshowShell";

const slides = [
  { id: "cover", label: "Cover", content: <p>Cover body</p> },
  { id: "mid", label: "Middle", content: ({ index }: { index: number }) => <p>Middle {index}</p> },
  { id: "end", label: "End", content: <p>End body</p> },
];

describe("MeySlideshow", () => {
  it("renders all slides with the first active, counter and rail current", () => {
    const html = renderToStaticMarkup(
      <MeySlideshow slides={slides} brand={<span>Deck brand</span>} onExit={() => undefined} />,
    );
    expect(html).toContain("Cover body");
    expect(html).toContain("Middle 1");
    expect(html).toContain("End body");
    expect(html).toContain('aria-label="1 of 3: Cover"');
    expect(html).toContain("<strong>01</strong>");
    expect(html).toContain('aria-current="step"');
    expect(html).toContain("Slide 1 of 3: Cover");
    expect(html).toContain("Deck brand");
    expect(html).toContain("aria-label=\"Previous slide\"");
    expect(html).toContain("aria-label=\"Next slide\"");
  });

  it("omits exit affordance without onExit and renders function content", () => {
    const html = renderToStaticMarkup(<MeySlideshow slides={slides} />);
    expect(html).not.toContain("mey-slideshow__exit");
    expect(html).toContain("Middle 1");
  });

  it("first-slide header mode shows the full header on slide 1", () => {
    const html = renderToStaticMarkup(
      <MeySlideshow slides={slides} headerMode="first-slide" brand={<span>Deck brand</span>} onExit={() => undefined} />,
    );
    expect(html).toContain("Deck brand");
    expect(html).toContain("mey-slideshow__exit");
    expect(html).not.toContain("mey-slideshow__exit--floating");
  });

  it("headerMode none renders no brand or exit chrome", () => {
    const html = renderToStaticMarkup(
      <MeySlideshow slides={slides} headerMode="none" brand={<span>Deck brand</span>} onExit={() => undefined} />,
    );
    expect(html).not.toContain("Deck brand");
    expect(html).not.toContain("mey-slideshow__exit");
    expect(html).toContain("mey-slideshow__top--hidden");
  });

  it("renders nothing for an empty deck", () => {
    expect(renderToStaticMarkup(<MeySlideshow slides={[]} />)).toBe("");
  });
});

describe("MeySlideshow fullscreen + shell", () => {
  it("fullscreen mode adds the fixed class", () => {
    const html = renderToStaticMarkup(<MeySlideshow slides={slides} fullscreen />);
    expect(html).toContain("mey-slideshow--fullscreen");
  });

  it("MeySlideshowShell scopes children in a chromeless MeyShell", () => {
    const html = renderToStaticMarkup(
      <MeySlideshowShell theme="way">
        <p>Deck body</p>
      </MeySlideshowShell>,
    );
    expect(html).toContain("data-mey-shell");
    expect(html).toContain("Deck body");
  });
});
