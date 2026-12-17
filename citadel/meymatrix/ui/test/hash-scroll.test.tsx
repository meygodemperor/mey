import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyHashScroll } from "../src/components/MeyHashScroll";

describe("MeyHashScroll", () => {
  it("renders nothing (effect-only deep-link scroller)", () => {
    expect(renderToStaticMarkup(<MeyHashScroll />)).toBe("");
  });

  it("is registered as a kit export in the manifest", async () => {
    const manifest = (await import("../mey.manifest.mjs")) as {
      exports: Record<string, { kind: string }>;
    };
    expect(manifest.exports.MeyHashScroll?.kind).toBe("module");
  });
});
