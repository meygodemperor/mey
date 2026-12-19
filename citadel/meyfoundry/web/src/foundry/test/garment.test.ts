import { beforeAll, describe, expect, it } from "vitest";
import * as THREE from "three";
import type { BaseId } from "@/lib/character-types";
import { extractShellGeometries, profileSweep } from "../garment";
import { loadBase, type LoadedBase } from "./helpers";

/**
 * Golden tests — shell extraction counts on both bases.
 * Covers are the deterministic Phase B probes:
 *  - head shell: `dom === "Head" ? 1 : 0`, offset 0.009, smooth 2, edge 0.5
 *  - belt band: pelvis-region Y band (band 0.08 around pelvis.y+0.045,
 *    ProceduralBelt's cover shape), offset 0.012, smooth 3, edge 0.4
 * Counts are exact triangle totals of the extracted shells; a change
 * means the GLB, skeleton binding, or extraction math changed.
 */

function triCount(shells: { geo: THREE.BufferGeometry }[]): number {
  return shells.reduce(
    (n, sh) => n + (sh.geo.getIndex()?.count ?? 0) / 3,
    0,
  );
}

const loaded = new Map<BaseId, LoadedBase>();

beforeAll(async () => {
  for (const id of ["superhero-male", "superhero-female"] as BaseId[]) {
    loaded.set(id, await loadBase(id));
  }
}, 60000);

describe("extractShellGeometries — head shell counts (both bases)", () => {
  it("male: 1 geometry, 2490 triangles", () => {
    const { plan } = loaded.get("superhero-male")!;
    const shells = extractShellGeometries(
      plan.sources,
      (_p, dom) => (dom === "Head" ? 1 : 0),
      0.009,
      2,
      0.5,
    );
    expect(shells).toHaveLength(1);
    expect(triCount(shells)).toBe(2490);
  });

  it("female: 1 geometry, 2702 triangles", () => {
    const { plan } = loaded.get("superhero-female")!;
    const shells = extractShellGeometries(
      plan.sources,
      (_p, dom) => (dom === "Head" ? 1 : 0),
      0.009,
      2,
      0.5,
    );
    expect(shells).toHaveLength(1);
    expect(triCount(shells)).toBe(2702);
  });
});

describe("extractShellGeometries — belt band counts (both bases)", () => {
  function beltShells(baseId: BaseId) {
    const { plan } = loaded.get(baseId)!;
    const pelvis = plan.pos("pelvis")!;
    const band = 0.08;
    const y0 = pelvis.y + 0.045 - band / 2;
    const y1 = pelvis.y + 0.045 + band / 2;
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    return extractShellGeometries(
      plan.sources,
      (p, dom) => {
        if (!["pelvis", "spine_01", "thigh_r", "thigh_l"].includes(dom)) return 0;
        return sstep(y0 - 0.02, y0 + 0.016, p.y) * sstep(y1 + 0.02, y1 - 0.016, p.y);
      },
      0.012,
      3,
      0.4,
    );
  }

  it("male: 1 geometry, 144 triangles", () => {
    const shells = beltShells("superhero-male");
    expect(shells).toHaveLength(1);
    expect(triCount(shells)).toBe(144);
  });

  it("female: 1 geometry, 152 triangles", () => {
    const shells = beltShells("superhero-female");
    expect(shells).toHaveLength(1);
    expect(triCount(shells)).toBe(152);
  });

  it("empty cover yields no shells on either base", () => {
    for (const id of ["superhero-male", "superhero-female"] as BaseId[]) {
      const shells = extractShellGeometries(
        loaded.get(id)!.plan.sources,
        () => 0,
        0.01,
        1,
        0.5,
      );
      expect(shells).toHaveLength(0);
    }
  });
});

describe("extractShellGeometries — subdivide option (round-2 review)", () => {
  it("subdivide=1 resolves the same head shell finer, weights valid", async () => {
    const { probeGeometry } = await import("../probe");
    for (const id of ["superhero-male", "superhero-female"] as BaseId[]) {
      const { plan } = loaded.get(id)!;
      const plain = extractShellGeometries(
        plan.sources,
        (_p, dom) => (dom === "Head" ? 1 : 0),
        0.009,
        2,
        0.5,
      );
      const sub = extractShellGeometries(
        plan.sources,
        (_p, dom) => (dom === "Head" ? 1 : 0),
        0.009,
        2,
        0.5,
        { subdivide: 1 },
      );
      // finer resolution of the same region: >3× the triangles,
      // still skin-valid, and no longer max edge than the plain shell
      expect(triCount(sub)).toBeGreaterThan(triCount(plain) * 3);
      const p = probeGeometry(sub[0].geo);
      expect(p.zeroWeightVerts).toBe(0);
      expect(p.badWeightSums).toBe(0);
      expect(p.maxEdgeLength).toBeLessThan(
        probeGeometry(plain[0].geo).maxEdgeLength,
      );
    }
  });

  it("subdivide with empty cover still yields nothing", () => {
    for (const id of ["superhero-male", "superhero-female"] as BaseId[]) {
      const shells = extractShellGeometries(
        loaded.get(id)!.plan.sources,
        () => 0,
        0.01,
        1,
        0.5,
        { subdivide: 1 },
      );
      expect(shells).toHaveLength(0);
    }
  });
});

describe("profileSweep sanity", () => {
  it("5-point sweep at 10 radial segs builds 57 verts (5 rings + 2 caps)", () => {
    const pts = [-0.042, -0.02, 0, 0.02, 0.042].map(
      (x, i) =>
        new THREE.Vector3(x, [0.054, 0.047, 0.045, 0.047, 0.054][i], [0.05, 0.057, 0.06, 0.057, 0.05][i]),
    );
    const geo = profileSweep(pts, [0.0025, 0.0085, 0.011, 0.0085, 0.0025], 10, 0.55);
    expect(geo.getAttribute("position").count).toBe(57);
    expect((geo.getIndex()?.count ?? 0) / 3).toBeGreaterThan(0);
  });
});
