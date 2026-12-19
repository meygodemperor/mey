import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  loadCharacterState,
  migrateV1ToV2,
  validateV2,
} from "../validate";

/**
 * Phase E migration contracts: every legacy v1 state migrates to a
 * valid v2 with no piece loss. Fixtures mirror the on-disk legacy
 * files (eyestar / smoke-hero / posetest / posetest2 / god-emperor);
 * the on-disk files themselves are also loaded and checked.
 */

const eyestarV1 = {
  baseId: "superhero-male",
  name: "Eyestar Hero",
  seed: 66,
  slots: {
    cape: { pieceId: "cape-long", colors: { primary: "#9d0b18", secondary: "#5c060e", accent: "#ffffff" } },
    belt: { pieceId: "belt-classic", colors: { primary: "#1a1a1a", secondary: "#c1121f", accent: "#ffffff" } },
    emblem: { pieceId: "emblem-star", colors: { primary: "#ffffff", secondary: "#c1121f", accent: "#ffffff" } },
  },
};

const smokeV1 = {
  baseId: "superhero-male",
  name: "Smoke Hero",
  seed: 66,
  slots: {
    suit: { pieceId: "suit-ranger-male", colors: { primary: "#ffffff", secondary: "#c9a227", accent: "#ffffff" } },
    cape: { pieceId: "cape-classic", colors: { primary: "#35205e", secondary: "#35205e", accent: "#35205e" } },
    mask: { pieceId: "mask-hood-male", colors: { primary: "#ffffff", secondary: "#c9a227", accent: "#ffffff" } },
    belt: { pieceId: "belt-hex", colors: { primary: "#4a2f1d", secondary: "#ffd700", accent: "#ffd700" } },
    emblem: { pieceId: "emblem-star", colors: { primary: "#ffd700", secondary: "#ffd700", accent: "#ffd700" } },
  },
};

const posetestV1 = {
  baseId: "superhero-male",
  name: "Pose Test",
  seed: 66,
  pose: { preset: "hero-raise" },
  slots: {
    suit: { pieceId: "suit-white", colors: { primary: "#f5f2ea", secondary: "#c9a227", accent: "#ffffff" } },
    mask: { pieceId: "mask-beard", colors: { primary: "#6b4a2f", secondary: "#c9a227", accent: "#ffffff" } },
    prop: { pieceId: "prop-energy-blade", colors: { primary: "#ff2438", secondary: "#cfd4da", accent: "#ffffff" } },
  },
};

const posetest2V1 = {
  baseId: "superhero-male",
  name: "Pose Test 2",
  seed: 66,
  pose: { preset: "t-pose", bones: { upperarm_l: [0, 0, -78] as [number, number, number] } },
  slots: {},
};

describe("v1 → v2 migration", () => {
  it("eyestar: garments in layer order, palettes + params preserved", () => {
    const v2 = migrateV1ToV2(eyestarV1);
    expect(v2.version).toBe(2);
    expect(v2.garments.map((g) => g.recipeId)).toEqual([
      "emblem-star",
      "belt-classic",
      "cape-long",
    ]);
    const cape = v2.garments.find((g) => g.recipeId === "cape-long")!;
    expect(cape.palette?.primary).toBe("#9d0b18");
    expect(cape.params?.length).toBe(1.1);
    expect(validateV2(v2).ok).toBe(true);
  });

  it("smoke-hero: hood routes to face.hair, suit stays a garment", () => {
    const v2 = migrateV1ToV2(smokeV1);
    expect(v2.face.hair?.recipeId).toBe("mask-hood-male");
    expect(v2.garments.map((g) => g.recipeId)).toContain("suit-ranger-male");
    expect(validateV2(v2).ok).toBe(true);
  });

  it("posetest: mask-slot beard routes to face.beard (old kind-dispatch case)", () => {
    const v2 = migrateV1ToV2(posetestV1);
    expect(v2.face.beard?.recipeId).toBe("mask-beard");
    expect(v2.face.beard?.palette?.primary).toBe("#6b4a2f");
    expect(v2.pose?.preset).toBe("hero-raise");
    expect(v2.garments.map((g) => g.recipeId)).toContain("prop-energy-blade");
  });

  it("posetest2: deprecated bones escape hatch preserved verbatim", () => {
    const v2 = migrateV1ToV2(posetest2V1);
    expect(v2.pose?.bones?.upperarm_l).toEqual([0, 0, -78]);
    expect(v2.garments).toEqual([]);
    expect(validateV2(v2).ok).toBe(true);
  });

  it("loadCharacterState migrates v1 and passes v2 through idempotently", () => {
    const migrated = loadCharacterState(eyestarV1);
    const reloaded = loadCharacterState(migrated);
    expect(reloaded).toEqual(migrated);
  });

  it("garbage is rejected with errors", () => {
    expect(() => loadCharacterState({ nope: true })).toThrow();
    expect(() => loadCharacterState({ version: 2, baseId: "nope" })).toThrow();
    const bad = loadCharacterState(eyestarV1) as unknown as Record<string, unknown>;
    bad.baseId = "nope";
    expect(validateV2(bad).ok).toBe(false);
  });
});

describe("on-disk legacy states load as valid v2 with no piece loss", () => {
  const slugs = ["eyestar", "smoke-hero", "posetest", "posetest2", "god-emperor"];
  for (const slug of slugs) {
    it(slug, () => {
      const path = fileURLToPath(
        new URL(`../../../characters/${slug}/state.json`, import.meta.url),
      );
      const raw = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
      const v2 = loadCharacterState(raw);
      expect(validateV2(v2).ok).toBe(true);
      const slots = (raw.slots ?? {}) as Record<string, { pieceId?: string }>;
      const present = new Set([
        ...v2.garments.map((g) => g.recipeId),
        ...(v2.face.hair ? [v2.face.hair.recipeId] : []),
        ...(v2.face.beard ? [v2.face.beard.recipeId] : []),
        ...(v2.face.brows ? [v2.face.brows.recipeId] : []),
        ...v2.face.marks.map((m) => m.recipeId),
      ]);
      for (const piece of Object.values(slots)) {
        if (piece?.pieceId) expect(present.has(piece.pieceId), slug).toBe(true);
      }
    });
  }

  it("god-emperor: targets+grips survive, beard-asset + forehead mark routed to face", () => {
    const path = fileURLToPath(
      new URL("../../../characters/god-emperor/state.json", import.meta.url),
    );
    const v2 = loadCharacterState(JSON.parse(readFileSync(path, "utf8")) as unknown);
    expect(v2.pose?.targets?.rightWrist?.anchor).toBe("Head");
    expect(v2.pose?.grips?.right?.bladeDirWorld).toEqual([1, 0, 0]);
    expect(v2.face.beard?.recipeId).toBe("beard-asset");
    expect(v2.face.marks.map((m) => m.recipeId)).toContain("mask-forehead-eye");
    expect(v2.garments.map((g) => g.recipeId)).toContain("suit-white");
    expect(v2.garments.map((g) => g.recipeId)).toContain("device-wrist");
  });
});
