import { describe, expect, it } from "vitest";
import { PACK_LEGACY_TOKENS } from "../src/brand/packs.gen";

describe("generated pack bags", () => {
  it("derives legacy tokens from pack CSS (signal, paper)", () => {
    expect(PACK_LEGACY_TOKENS.signal.canonical["--background"]).toBe("#0a0513");
    expect(PACK_LEGACY_TOKENS.signal.canonical["--primary"]).toBe("#6610f2");
    expect(PACK_LEGACY_TOKENS.paper.canonical["--background"]).toBe("#f6f3ea");
    expect(PACK_LEGACY_TOKENS.paper.canonical["--radius"]).toBe("0.75rem");
    expect(PACK_LEGACY_TOKENS.paper.dark?.["--background"]).toBe("#0a0a0a");
    expect(PACK_LEGACY_TOKENS.paper.dark?.["--radius"]).toBe("0.75rem");
  });

  it("porcelain and brutal bags carry their accents", () => {
    expect(PACK_LEGACY_TOKENS.porcelain.canonical["--primary"]).toBe("#ff4400");
    expect(PACK_LEGACY_TOKENS.brutal.canonical["--primary"]).toBe("#ffe600");
  });
});
