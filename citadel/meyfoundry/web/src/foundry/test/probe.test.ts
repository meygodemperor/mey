import { beforeAll, describe, expect, it } from "vitest";
import * as THREE from "three";
import type { BaseId } from "@/lib/character-types";
import {
  extractShellGeometries,
  loftBandGeometry,
  subdivideWeighted,
} from "../garment";
import { probeGeometry, probeMask, summarizeProbe } from "../probe";
import { loadBase, type LoadedBase } from "./helpers";

/**
 * Round-2 system-review probes — the numeric fast-kill for design
 * experiments (see probe.ts). These assertions encode the round-2
 * loop evidence as numbers:
 *  - the legacy belt shell carries a 52mm hip triangle on a 70mm
 *    band (the visible "side spikes", loops 5–9);
 *  - the parametric loft band has zero needles/degenerates and a
 *    shorter max edge on BOTH bases;
 *  - subdivision halves the mask-cut stair-step size exactly;
 *  - subdivided/lofted geometry keeps valid skin weights.
 */

function triGeo(
  tris: [number, number, number][][],
  normals?: [number, number, number][],
  skinWeights?: [number, number, number, number][],
): THREE.BufferGeometry {
  const positions: number[] = [];
  const ns: number[] = [];
  const sw: number[] = [];
  const si: number[] = [];
  tris.forEach((t, ti) => {
    t.forEach((v, k) => {
      positions.push(v[0], v[1], v[2]);
      const n = normals?.[ti] ?? [0, 0, 1];
      ns.push(n[0], n[1], n[2]);
      const w = skinWeights?.[ti] ?? [1, 0, 0, 0];
      sw.push(w[0], w[1], w[2], w[3]);
      si.push(0, 1, 2, 3);
      void k;
    });
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(ns, 3));
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint16Array(si), 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  return geo;
}

describe("probeGeometry — synthetic quality metrics", () => {
  it("flags a needle triangle as a spike, equilateral as clean", () => {
    const needle = triGeo([[[0, 0, 0], [0.1, 0, 0], [0.05, 0.004, 0]]]);
    const p = probeGeometry(needle);
    expect(p.spikes).toBe(1);
    expect(p.minAngleDeg).toBeLessThan(10);

    const eq = triGeo([[[0, 0, 0], [0.05, 0, 0], [0.025, 0.0433, 0]]]);
    const q = probeGeometry(eq);
    expect(q.spikes).toBe(0);
    expect(q.minAngleDeg).toBeGreaterThan(55);
    expect(q.maxEdgeOverMean).toBeCloseTo(1, 1);
  });

  it("counts degenerate and flipped triangles", () => {
    const geo = triGeo(
      [
        [[0, 0, 0], [0.05, 0, 0], [0.025, 0.0433, 0]], // ok
        [[0, 0, 0], [0.05, 0, 0], [0.1, 0, 0]], // collinear: degenerate
        [[0, 0, 0], [0.05, 0, 0], [0.025, 0.0433, 0]], // flipped normal
      ],
      [[0, 0, 1], [0, 0, 1], [0, 0, -1]],
    );
    const p = probeGeometry(geo);
    expect(p.degenerate).toBe(1);
    expect(p.flipped).toBe(1);
  });

  it("counts zero and non-normalised skin weights", () => {
    const geo = triGeo(
      [[[0, 0, 0], [0.05, 0, 0], [0.025, 0.0433, 0]]],
      undefined,
      [
        [0, 0, 0, 0], // zero — collapses when posed
      ],
    );
    const p = probeGeometry(geo);
    expect(p.zeroWeightVerts).toBe(3);

    const half = triGeo(
      [[[0, 0, 0], [0.05, 0, 0], [0.025, 0.0433, 0]]],
      undefined,
      [[0.5, 0, 0, 0]],
    );
    expect(probeGeometry(half).badWeightSums).toBe(3);
  });
});

function sstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const loaded = new Map<BaseId, LoadedBase>();
beforeAll(async () => {
  for (const id of ["superhero-male", "superhero-female"] as BaseId[]) {
    loaded.set(id, await loadBase(id));
  }
}, 60000);

/** The loop-8 legacy belt mask (CharacterModel ProceduralBelt). */
function legacyBelt(plan: LoadedBase["plan"]) {
  const pelvis = plan.pos("pelvis")!;
  const band = 0.07;
  const y0 = pelvis.y + 0.045 - band / 2;
  const y1 = pelvis.y + 0.045 + band / 2;
  const shells = extractShellGeometries(
    plan.sources,
    (p, dom) => {
      if (dom === "thigh_r" || dom === "thigh_l") {
        if (p.y < y0 - 0.004 || p.z < pelvis.z + 0.1) return 0;
      } else if (dom !== "pelvis" && dom !== "spine_01") return 0;
      return sstep(y0 - 0.02, y0 + 0.016, p.y) * sstep(y1 + 0.02, y1 - 0.016, p.y);
    },
    0.012,
    5,
    0.4,
  );
  return { shells, pelvis, y0, y1 };
}

describe("belt band — legacy shell vs parametric loft (both bases)", () => {
  it.each(["superhero-male", "superhero-female"] as BaseId[])(
    "%s: loft kills the long hip triangles the shell keeps",
    (id) => {
      const { plan } = loaded.get(id)!;
      const { shells, pelvis, y0, y1 } = legacyBelt(plan);
      const legacyGeo = shells[0].geo;
      const legacy = probeGeometry(legacyGeo);
      // Round-2 evidence: a ~52mm body triangle rides on the 70mm
      // band — its lower vertex is the visible beside-buckle spike.
      expect(legacy.maxEdgeLength).toBeGreaterThan(0.045);
      expect(legacy.degenerate).toBe(0);

      const loft = loftBandGeometry(plan, {
        centre: pelvis,
        yBottom: y0,
        yTop: y1,
        offset: 0.012,
        bones: new Set(["pelvis", "spine_01", "thigh_l", "thigh_r"]),
      })!;
      const p = probeGeometry(loft);
      expect(p.spikes).toBe(0);
      expect(p.degenerate).toBe(0);
      expect(p.flipped).toBe(0);
      expect(p.zeroWeightVerts).toBe(0);
      expect(p.badWeightSums).toBe(0);
      expect(p.maxEdgeLength).toBeLessThan(legacy.maxEdgeLength);
      expect(p.minAngleDeg).toBeGreaterThan(10);
      // default grid: 64 azimuth × 3 rows -> 65×4 verts, 384 tris
      expect(p.vertices).toBe(65 * 4);
      expect(p.triangles).toBe(64 * 3 * 2);
      // wrap column coincides with column 0 on every row
      const pos = loft.getAttribute("position") as THREE.BufferAttribute;
      for (let j = 0; j <= 3; j++) {
        const a = new THREE.Vector3().fromBufferAttribute(pos, j * 65);
        const b = new THREE.Vector3().fromBufferAttribute(pos, j * 65 + 64);
        expect(a.distanceTo(b)).toBeLessThan(1e-6);
      }
      // every vertex sits at its row height (±surface slope slack)
      for (let i = 0; i < pos.count; i++) {
        expect(pos.getY(i)).toBeGreaterThanOrEqual(y0 - 0.01);
        expect(pos.getY(i)).toBeLessThanOrEqual(y1 + 0.01);
      }
    },
  );
});

describe("weighted subdivision — probe-verified invariants (both bases)", () => {
  it.each(["superhero-male", "superhero-female"] as BaseId[])(
    "%s: ×4 triangles, originals preserved, weights valid, cut finer",
    (id) => {
      const { plan } = loaded.get(id)!;
      const src = plan.sources[0];
      const before = probeGeometry(src.geo);
      const sub = subdivideWeighted(src.geo, 1);
      const after = probeGeometry(sub);
      expect(after.triangles).toBe(before.triangles * 4);
      expect(after.maxEdgeLength).toBeLessThan(before.maxEdgeLength * 0.6);
      expect(after.zeroWeightVerts).toBe(0);
      expect(after.badWeightSums).toBe(0);
      expect(after.degenerate).toBe(0);
      // interpolating: original vertex positions untouched
      const op = src.geo.getAttribute("position") as THREE.BufferAttribute;
      const np = sub.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < op.count; i++) {
        expect(np.getX(i)).toBe(op.getX(i));
        expect(np.getY(i)).toBe(op.getY(i));
        expect(np.getZ(i)).toBe(op.getZ(i));
      }
      expect(summarizeProbe("sub1", after)).toContain("tris=");

      // mask-cut stair-step halves: straddle max edge at the eye cut
      const H = plan.pos("Head")!;
      const eyeMask = (p: THREE.Vector3, dom: string) => {
        if (dom !== "Head") return 0;
        const rel = p.clone().sub(H);
        const e =
          Math.pow((rel.x - 0.033) / 0.024, 2) +
          Math.pow((rel.y - 0.09) / 0.0145, 2) +
          Math.pow((rel.z - 0.09) / 0.06, 2);
        return sstep(0.6, 1.25, e);
      };
      const m0 = probeMask(plan.sources, eyeMask, 0.38);
      const m1 = probeMask(
        [{ geo: sub, boneNames: src.boneNames, bindMatrix: src.bindMatrix }],
        eyeMask,
        0.38,
      );
      expect(m1.straddleMaxEdge).toBeLessThan(m0.straddleMaxEdge * 0.6);
      expect(m1.keptTris).toBeGreaterThan(m0.keptTris * 3);
    },
  );

  it("midpoint skin blend merges per-bone weights and renormalises", () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3),
    );
    geo.setIndex([0, 1, 2]);
    geo.setAttribute(
      "skinIndex",
      new THREE.BufferAttribute(new Uint16Array([0, 1, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0]), 4),
    );
    geo.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute(
        [0.8, 0.2, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0],
        4,
      ),
    );
    const sub = subdivideWeighted(geo, 1);
    expect(probeGeometry(sub).triangles).toBe(4); // 1→4 with centre tri
    const sw = sub.getAttribute("skinWeight") as THREE.BufferAttribute;
    const si = sub.getAttribute("skinIndex") as THREE.BufferAttribute;
    // vertex 3 = midpoint of edge 0-1: bones {0:0.4+0.25, 1:0.1, 2:0.25}
    const w = [0, 1, 2, 3].map((k) => sw.getComponent(3, k));
    const idx = [0, 1, 2, 3].map((k) => si.getComponent(3, k));
    expect(w.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 6);
    expect(idx[w.indexOf(Math.max(...w))]).toBe(0);
  });

  it("levels clamp to 3 (cost is explicit)", () => {
    const geo = triGeo([[[0, 0, 0], [0.05, 0, 0], [0.025, 0.0433, 0]]]);
    expect(probeGeometry(subdivideWeighted(geo, 9)).triangles).toBe(64);
    expect(probeGeometry(subdivideWeighted(geo, 0)).triangles).toBe(1);
  });
});
