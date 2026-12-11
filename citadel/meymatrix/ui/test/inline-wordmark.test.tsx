import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyInlineWordmark } from "../src/wordmark/MeyInlineWordmark";

describe("MeyInlineWordmark", () => {
  it("renders a Mey<Word> token as the two-tone wordmark, plain text elsewhere", () => {
    const html = renderToStaticMarkup(
      <MeyInlineWordmark text="Power to MeyVanguard, by every hero." element="abyss" />,
    );
    expect(html).toContain("Power to ");
    expect(html).toContain('aria-label="MeyVanguard"');
    expect(html).toContain(">Mey</span>");
    expect(html).toContain(">Vanguard</span>");
    expect(html).toContain(", by every hero.");
    expect(html).not.toContain(">MeyVanguard</span>");
  });

  it("splits every occurrence, not just the first", () => {
    const html = renderToStaticMarkup(
      <MeyInlineWordmark text="MeyVanguard rises; MeyVanguard endures." element="abyss" />,
    );
    expect(html.match(/aria-label="MeyVanguard"/g)).toHaveLength(2);
    expect(html).toContain(">Vanguard</span>");
  });

  it("leaves copy without a brand token untouched (no wordmark markup)", () => {
    const html = renderToStaticMarkup(<MeyInlineWordmark text="No brands here." />);
    expect(html).toContain("No brands here.");
    expect(html).not.toContain("mey-wordmark");
  });

  it("does not match a bare Mey or a lowercase suffix", () => {
    const html = renderToStaticMarkup(<MeyInlineWordmark text="Mey and Meyfoo stay plain." />);
    expect(html).toContain("Mey and Meyfoo stay plain.");
    expect(html).not.toContain("mey-wordmark");
  });

  it("resolves canon brands to their fixed element without a prop", () => {
    const html = renderToStaticMarkup(<MeyInlineWordmark text="Welcome to MeyAvatar." />);
    expect(html).toContain('data-wordmark-element="sun"');
    expect(html).toContain('aria-label="MeyAvatar"');
    expect(html).toContain(">Avatar</span>");
  });

  it("an explicit element prop wins over the canon map for every token", () => {
    const html = renderToStaticMarkup(
      <MeyInlineWordmark text="MeyAvatar meets MeyVanguard." element="water" />,
    );
    expect(html).toContain('data-wordmark-element="water"');
    expect(html.match(/data-wordmark-element="water"/g)).toHaveLength(2);
    expect(html).not.toContain('data-wordmark-element="sun"');
  });

  it("scans string children and passes non-string children through", () => {
    const fromChildren = renderToStaticMarkup(
      <MeyInlineWordmark element="abyss">For MeyVanguard.</MeyInlineWordmark>,
    );
    expect(fromChildren).toContain('aria-label="MeyVanguard"');

    const passthrough = renderToStaticMarkup(
      <MeyInlineWordmark>
        <em>MeyVanguard stays markup.</em>
      </MeyInlineWordmark>,
    );
    expect(passthrough).toContain("<em>MeyVanguard stays markup.</em>");
    expect(passthrough).not.toContain("mey-wordmark");
  });

  it("forwards mode/font knobs to each wordmark", () => {
    const html = renderToStaticMarkup(
      <MeyInlineWordmark text="MeyVanguard" element="abyss" mode="light" font="rajdhani" />,
    );
    expect(html).toContain('data-mode="light"');
    expect(html).toContain("Rajdhani");
  });
});
