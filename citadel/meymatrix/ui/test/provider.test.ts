import { describe, expect, it } from "vitest";
import { resolveMeyElement } from "../src/provider/MeyProvider";

describe("resolveMeyElement", () => {
  it("explicit prop wins over context", () => {
    expect(resolveMeyElement("fire", "air", "MeyEye")).toBe("fire");
  });

  it("falls back to the provider element", () => {
    expect(resolveMeyElement(undefined, "wheel", "MeyEmblem")).toBe("wheel");
  });

  it("throws when neither is set", () => {
    expect(() => resolveMeyElement(undefined, undefined, "MeyEye")).toThrow(
      "MeyEye: no element",
    );
  });
});
