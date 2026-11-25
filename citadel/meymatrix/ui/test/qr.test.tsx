import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyQR } from "../src/qr/MeyQR";
import { MeyProvider } from "../src/provider/MeyProvider";

describe("MeyQR", () => {
  it("defaults to scan-safe near-black modules on a white plate", () => {
    const html = renderToStaticMarkup(<MeyQR url="https://meycult.com" element="fire" />);
    expect(html).toContain('data-element="fire"');
    expect(html).toContain("color:#111111");
    expect(html).toContain('fill="#ffffff"');
  });

  it("falls back to the provider element", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="air">
        <MeyQR url="https://meycult.com" />
      </MeyProvider>,
    );
    expect(html).toContain('data-element="air"');
  });

  it("throws without an element and rejects the wordmark-only way", () => {
    expect(() => renderToStaticMarkup(<MeyQR url="https://meycult.com" />)).toThrow();
    expect(() =>
      renderToStaticMarkup(
        <MeyProvider element="way">
          <MeyQR url="https://meycult.com" />
        </MeyProvider>,
      ),
    ).toThrow(/wordmark-only/);
  });
});
