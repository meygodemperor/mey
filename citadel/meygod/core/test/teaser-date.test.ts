import { describe, it, expect } from "vitest";
import {
  angelRuns,
  diffParts,
  isAngelValue,
  pad2,
  parseTeaserTarget,
  teaserPhase,
} from "../src/lib/teaser-date";
import { teaserEyeBrand } from "../src/components/teaser/eye-of";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describe("diffParts (pure time math)", () => {
  it("breaks a future delta into whole days/hours/mins/secs", () => {
    const now = Date.UTC(2026, 0, 1, 0, 0, 0);
    const parts = diffParts(now + 2 * DAY + 3 * HOUR + 4 * 60_000 + 5_000, now);
    expect(parts).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5, done: false });
  });

  it("reads a passed target as done at epoch zeros", () => {
    expect(diffParts(0, Date.now())).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      done: true,
    });
  });

  it("hours wrap at 24", () => {
    const now = 0;
    expect(diffParts(now + 26 * HOUR, now).hours).toBe(2);
  });
});

describe("pad2", () => {
  it("zero-pads to two digits", () => {
    expect(pad2(0)).toBe("00");
    expect(pad2(7)).toBe("07");
    expect(pad2(66)).toBe("66");
  });
});

describe("teaserPhase (phase machine)", () => {
  const target = 1_000_000;

  it("is countdown before T-0", () => {
    expect(teaserPhase(target, target - 1)).toBe("countdown");
  });

  it("is ended at/after T-0 with no live window", () => {
    expect(teaserPhase(target, target)).toBe("ended");
    expect(teaserPhase(target, target + 1)).toBe("ended");
  });

  it("holds a live window when one is configured", () => {
    expect(teaserPhase(target, target + 1, HOUR)).toBe("live");
    expect(teaserPhase(target, target + HOUR - 1, HOUR)).toBe("live");
    expect(teaserPhase(target, target + HOUR, HOUR)).toBe("ended");
  });
});

describe("parseTeaserTarget (env override + fallback)", () => {
  it("prefers the env override when parseable", () => {
    const at = parseTeaserTarget("2026-10-04T16:00:00+02:00", "2027-01-01T00:00:00+00:00");
    expect(at).toBe(Date.parse("2027-01-01T00:00:00+00:00"));
  });

  it("falls back when the env override is garbage", () => {
    const at = parseTeaserTarget("2026-10-04T16:00:00+02:00", "not-a-date");
    expect(at).toBe(Date.parse("2026-10-04T16:00:00+02:00"));
  });

  it("falls back when no env override is set", () => {
    const at = parseTeaserTarget("2026-10-04T16:00:00+02:00", undefined);
    expect(at).toBe(Date.parse("2026-10-04T16:00:00+02:00"));
  });

  it("never resolves to NaN — a broken input reads as already ended", () => {
    expect(parseTeaserTarget("garbage", "also garbage")).toBe(0);
  });
});

describe("angel numbers", () => {
  it("accepts repeated nonzero digits", () => {
    for (const n of [11, 22, 33, 44, 55, 66, 77, 88, 99, 111, 666, 1111]) {
      expect(isAngelValue(n), String(n)).toBe(true);
    }
  });

  it("rejects singles, zero, and mixed digits", () => {
    for (const n of [0, 5, 10, 12, 100, 123, 606]) {
      expect(isAngelValue(n), String(n)).toBe(false);
    }
  });

  it("flags each cell of a DD:HH:MM:SS row", () => {
    expect(angelRuns([66, 11, 5, 0])).toEqual([true, true, false, false]);
  });
});

describe("teaserEyeBrand (enterprise → sigil)", () => {
  it("maps the built-in enterprises to their own sigils", () => {
    expect(teaserEyeBrand("meygod")).toBe("god");
    expect(teaserEyeBrand("meycult")).toBe("cult");
    expect(teaserEyeBrand("vanguard")).toBe("vanguard");
    expect(teaserEyeBrand("meyfoundry")).toBe("foundry");
  });

  it("lets an explicit eye brand win", () => {
    expect(teaserEyeBrand("meygod", "cult")).toBe("cult");
  });

  it("falls back to the house default for unknown/absent brands", () => {
    expect(teaserEyeBrand("future-brand")).toBe("god");
    expect(teaserEyeBrand(undefined)).toBe("god");
  });
});
