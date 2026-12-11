import { describe, expect, it } from "vitest";
import { formatCompactCount, formatDateLong, formatDateShort, formatMoneyCents, formatNumber } from "../src/format";
import { formatMoneyCents as viaChat } from "../src/chat/MeyUsageMeter";

describe("kit formatters (src/format)", () => {
  it("groups thousands manually, incl. negatives", () => {
    expect(formatNumber(28500)).toBe("28,500");
    expect(formatNumber(-1234567)).toBe("-1,234,567");
    expect(formatNumber(0)).toBe("0");
  });

  it("formats short and long dates deterministically", () => {
    expect(formatDateShort("2027-01-01T12:00:00")).toBe("1 Jan 2027");
    expect(formatDateLong("2027-01-01T12:00:00")).toBe("Friday, 1 January 2027");
    expect(formatDateShort("not-a-date")).toBe("not-a-date");
  });

  it("formats compact counts", () => {
    expect(formatCompactCount(950)).toBe("950");
    expect(formatCompactCount(46_000)).toBe("46k");
    expect(formatCompactCount(1_500_000)).toBe("1.5M");
  });

  it("formats integer cents without throwing on unknown currency", () => {
    const squash = (s: string) => s.replace(/[\s  ,]/g, "");
    expect(squash(formatMoneyCents(2_850_000, "ZAR"))).toContain("28500");
    expect(squash(formatMoneyCents(12345, "XXX"))).toContain("12345");
    expect(formatMoneyCents(100, "ZAR")).toBe(viaChat(100, "ZAR"));
  });
});
