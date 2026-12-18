import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyHeroWordmark } from "../src/wordmark/MeyHeroWordmark";

describe("MeyHeroWordmark", () => {
  it("adds the prophecy sticker under fire", () => {
    const html = renderToStaticMarkup(<MeyHeroWordmark element="fire" />);
    expect(html).toContain("data-mey-hero-wordmark");
    expect(html).toContain('data-hero-element="fire"');
    expect(html).toContain("mey-hero-wordmark--fire");
    expect(html).toContain("mey-hero-wordmark__sticker");
    expect(html).toContain("The call sheet");
    expect(html).not.toContain("mey-hero-wordmark__tag");
    expect(html).toContain('data-wordmark-element="fire"');
  });

  it("adds the tag above and caption below for sun", () => {
    const html = renderToStaticMarkup(<MeyHeroWordmark element="sun" />);
    expect(html).toContain("mey-hero-wordmark--sun");
    expect(html).toContain("mey-hero-wordmark__tag");
    expect(html).toContain("Wake up!");
    expect(html).toContain("mey-hero-wordmark__sticker");
    expect(html).toContain("Awaken your superhero");
    expect(html).not.toContain("Religion of Superheroes");
    expect(html).toContain('data-wordmark-element="sun"');
  });

  it("keeps other elements to a plain wordmark", () => {
    const html = renderToStaticMarkup(<MeyHeroWordmark element="water" />);
    expect(html).toContain("mey-hero-wordmark--water");
    // water canon (712d991): hero lockup, still no tag/caption here.
    expect(html).toContain("mey-wordmark--hero");
    expect(html).toContain(">Hero</span>");
    expect(html).not.toContain("mey-hero-wordmark__tag");
    expect(html).not.toContain("mey-hero-wordmark__caption");
  });

  it("treats null as hidden and undefined as the element default", () => {
    const html = renderToStaticMarkup(
      <MeyHeroWordmark element="sun" tag={null} caption={null} />,
    );
    expect(html).not.toContain("Wake up!");
    expect(html).not.toContain("Awaken your superhero");
    expect(html).not.toContain("mey-hero-wordmark__tag");
    expect(html).not.toContain("mey-hero-wordmark__caption");
  });

  it("accepts explicit copy for any element", () => {
    const html = renderToStaticMarkup(
      <MeyHeroWordmark element="water" tag="Dive in" caption="The tide is yours" />,
    );
    expect(html).toContain("Dive in");
    expect(html).toContain("The tide is yours");
    expect(html).toContain("mey-hero-wordmark__tag");
    expect(html).toContain("mey-hero-wordmark__sticker");
  });

  it("passes the wordmark knobs through", () => {
    const html = renderToStaticMarkup(
      <MeyHeroWordmark element="water" mode="light" font="rajdhani" />,
    );
    expect(html).toContain('data-mode="light"');
    expect(html).toContain("Rajdhani");
  });
});
