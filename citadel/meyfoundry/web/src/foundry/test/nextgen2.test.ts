import { beforeAll, describe, expect, it } from "vitest";
import * as THREE from "three";
import type { BaseId } from "@/lib/character-types";
import { loadBase, type LoadedBase } from "./helpers";
import {
  chestRefUp,
  computeSeatingFrame,
  frameAxes,
  legacyChestFrame,
} from "../seating";
import {
  boxProjectDecal,
  drapedDecalGeometry,
  projectSkinnedDecal,
  sizedFrame,
} from "../decal";
import {
  decalProbePass,
  probeDecal,
  probeGeometry,
  probeOverlap,
  probeSeating,
  probeUv,
  vertexCurvature,
} from "../probe";
import { seamRibbonGeometry } from "../garment";
import {
  chaikinSmoothPoints,
  resampleSvgPath,
  smoothEmblemPath,
} from "../emblem-path";
import {
  MATERIAL_PRESETS,
  packMaskChannels,
  presetNormalData,
  trimStripData,
} from "../materials";
import { BakeCache, hashParts } from "../bake-cache";
import { drapeCapeGeometry } from "../cloth";
import { buildGarment } from "../garment";

/**
 * nextgen-2 golden tests — the acceptance numbers behind the gate
 * report. BEFORE state (legacy rx=-8 planes, measured 2026-12-14 on
 * superhero-male): batman normalAng 1.00deg / liftRange 53.5mm,
 * god-emperor 8.65deg / 70.5mm, superman 1.45deg / 57.7mm — all FAIL
 * the DECAL_GATES (see probe.ts). AFTER (seating frame + box
 * projection): roll ≤1.9deg, liftRange ≤0.9mm, normal ≤4.4deg,
 * scale ≤0.092, backface 0.
 */

const loaded = new Map<BaseId, LoadedBase>();
beforeAll(async () => {
  loaded.set("superhero-male", await loadBase("superhero-male"));
  loaded.set("superhero-female", await loadBase("superhero-female"));
}, 120000);

const HERO_PARAMS = [
  { name: "batman", y: 0.06, w: 0.27, h: 0.27 * 0.95 },
  { name: "god-emperor", y: -0.001, w: 0.24, h: 0.24 },
  { name: "superman", y: 0.07, w: 0.31, h: 0.31 * 0.82 },
];

describe("seating frame (T1.1)", () => {
  it("frameAxes is orthonormal; degenerate normal~=refUp guarded", () => {
    const n = new THREE.Vector3(0, 0.2, 0.98).normalize();
    const { xAxis, yAxis, zAxis } = frameAxes(n, new THREE.Vector3(0, 1, 0));
    expect(Math.abs(xAxis.dot(yAxis))).toBeLessThan(1e-6);
    expect(Math.abs(xAxis.dot(zAxis))).toBeLessThan(1e-6);
    expect(Math.abs(yAxis.dot(zAxis))).toBeLessThan(1e-6);
    expect(xAxis.length()).toBeCloseTo(1, 6);
    // degenerate: refUp parallel to normal must not NaN or roll-spin
    const d = frameAxes(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0));
    expect(Number.isFinite(d.xAxis.x + d.yAxis.y + d.zAxis.z)).toBe(true);
    expect(Math.abs(d.yAxis.dot(d.zAxis))).toBeLessThan(1e-6);
  });

  it("smoothed chest normal differs from legacy rx=-8 by the god-emperor pitch error", () => {
    const { plan } = loaded.get("superhero-male")!;
    const spine03 = plan.pos("spine_03")!;
    const bones = new Set(["spine_02", "spine_03"]);
    const frame = computeSeatingFrame(
      plan.sources,
      bones,
      spine03.clone().add(new THREE.Vector3(0, -0.001, 0.35)),
      chestRefUp(plan),
      0.24,
      0.24,
    )!;
    expect(frame.patchSamples).toBeGreaterThanOrEqual(5);
    const legacy = legacyChestFrame(plan, -0.001, 0.24, 0.24)!;
    const ang =
      (Math.acos(Math.min(1, Math.max(-1, legacy.zAxis.dot(frame.zAxis)))) * 180) /
      Math.PI;
    // measured 8.65deg — the crookedness the owner saw on MeyGod
    expect(ang).toBeGreaterThan(5);
    expect(ang).toBeLessThan(15);
  });
});

describe("probeDecal BEFORE vs AFTER (T1.2 acceptance)", () => {
  it.each(HERO_PARAMS)(
    "$name: legacy plane fails gates, fixed skinned decal passes",
    (c) => {
      const { plan } = loaded.get("superhero-male")!;
      const bones = new Set(["spine_02", "spine_03"]);
      const spine03 = plan.pos("spine_03")!;
      const frame = computeSeatingFrame(
        plan.sources,
        bones,
        spine03.clone().add(new THREE.Vector3(0, c.y, 0.35)),
        chestRefUp(plan),
        c.w,
        c.h,
      )!;
      const frameLike = {
        origin: frame.origin,
        xAxis: frame.xAxis,
        yAxis: frame.yAxis,
        zAxis: frame.zAxis,
        width: c.w,
        height: c.h,
        bones,
      };
      // BEFORE: legacy flat plane (hit + 0.02 lift, rx=-8)
      const legacy = legacyChestFrame(plan, c.y, c.w, c.h)!;
      const plane = new THREE.PlaneGeometry(c.w, c.h);
      plane.applyMatrix4(
        new THREE.Matrix4().compose(
          legacy.origin,
          legacy.quaternion,
          new THREE.Vector3(1, 1, 1),
        ),
      );
      const before = probeDecal(plane, plan.sources, frameLike);
      expect(decalProbePass(before)).toBe(false);
      expect(before.edgeLiftRangeMm).toBeGreaterThan(10);
      // AFTER: bind-space box-projected skinned decal
      const geo = projectSkinnedDecal(plan, sizedFrame(frame, c.w, c.h), {
        bones,
        lift: 0.014,
      })!;
      expect(geo).not.toBeNull();
      const after = probeDecal(geo, plan.sources, frameLike);
      expect(Math.abs(after.rollDeg)).toBeLessThanOrEqual(2);
      expect(after.edgeLiftRangeMm).toBeLessThanOrEqual(3);
      expect(after.normalAngleDeg).toBeLessThanOrEqual(5);
      expect(after.scaleResidual).toBeLessThanOrEqual(0.1);
      expect(after.backfaceTris).toBe(0);
      expect(decalProbePass(after)).toBe(true);
      // skin weights survive transfer (pose-proof by construction)
      const gp = probeGeometry(geo);
      expect(gp.hasSkin).toBe(true);
      expect(gp.badWeightSums).toBe(0);
      expect(gp.zeroWeightVerts).toBe(0);
    },
  );

  it("draped fallback also produces valid skinned geometry", () => {
    const { plan } = loaded.get("superhero-male")!;
    const bones = new Set(["spine_02", "spine_03"]);
    const spine03 = plan.pos("spine_03")!;
    const frame = computeSeatingFrame(
      plan.sources,
      bones,
      spine03.clone().add(new THREE.Vector3(0, 0.06, 0.35)),
      chestRefUp(plan),
      0.27,
      0.2565,
    )!;
    const geo = drapedDecalGeometry(plan, sizedFrame(frame, 0.27, 0.2565), {
      bones,
      lift: 0.014,
    })!;
    const gp = probeGeometry(geo);
    expect(gp.badWeightSums).toBe(0);
    expect(gp.zeroWeightVerts).toBe(0);
    const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
    expect(uv.getX(0)).toBeCloseTo(0, 3);
  });

  it("box projector alone yields a patch on the male chest", () => {
    const { plan } = loaded.get("superhero-male")!;
    const bones = new Set(["spine_02", "spine_03"]);
    const spine03 = plan.pos("spine_03")!;
    const frame = computeSeatingFrame(
      plan.sources,
      bones,
      spine03.clone().add(new THREE.Vector3(0, 0.06, 0.35)),
      chestRefUp(plan),
      0.27,
      0.2565,
    )!;
    const geo = boxProjectDecal(plan, sizedFrame(frame, 0.27, 0.2565), {
      bones,
      lift: 0.014,
    });
    expect(geo).not.toBeNull();
    expect(probeGeometry(geo!).triangles).toBeGreaterThan(100);
  });
});

describe("ghost seating probe + ribbon conformance (T2.2/T3.2)", () => {
  it("ribbon trim strip conforms: lifted, tapered, arc-length UVs", () => {
    const { plan } = loaded.get("superhero-male")!;
    const thigh = plan.pos("thigh_r")!;
    const calf = plan.pos("calf_r")!;
    const dir = new THREE.Vector3(-0.45, 0, 1).normalize();
    const targets = [0.3, 0.5, 0.7, 0.88].map((t) =>
      thigh.clone().lerp(calf, t).add(dir.clone().multiplyScalar(0.18)),
    );
    const geo = seamRibbonGeometry(plan, new Set(["thigh_r"]), targets, {
      width: 0.011,
      surfaceLift: 0.0072,
    })!;
    expect(geo).not.toBeNull();
    const seat = probeSeating(geo, plan.sources, new Set(["thigh_r"]));
    // lifted ~7.2mm above skin: all verts proud, none penetrating
    expect(seat.minDistMm).toBeGreaterThan(2);
    expect(seat.penetratingPct).toBe(0);
    const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
    // u (arc length) non-decreasing along the strip pairs
    let lastU = -1;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      expect(u).toBeGreaterThanOrEqual(lastU - 1e-9);
      lastU = Math.max(lastU, u);
    }
    expect(lastU).toBeGreaterThan(0.1); // real arc length in metres
    // end taper: first pair closer together than a middle pair
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    const pairW = (row: number) => {
      const a = new THREE.Vector3().fromBufferAttribute(pos, row * 2);
      const b = new THREE.Vector3().fromBufferAttribute(pos, row * 2 + 1);
      return a.distanceTo(b);
    };
    const midRow = Math.floor(uv.count / 4);
    expect(pairW(0)).toBeLessThan(pairW(midRow) * 0.8);
  });
});

describe("svg resampling (T1.6)", () => {
  it("resamples Q/A curve paths (kit eye) into dense polylines", () => {
    const eye = "M2 32 Q32 4 62 32 Q32 60 2 32 Z M32 20 a12 12 0 1 0 0.001 0";
    const subs = resampleSvgPath(eye);
    expect(subs.length).toBeGreaterThanOrEqual(2);
    expect(subs[0]!.length).toBeGreaterThan(20);
    // first subpath closes back to its start
    const first = subs[0]![0]!;
    const last = subs[0]![subs[0]!.length - 1]!;
    expect(Math.hypot(first.x - last.x, first.y - last.y)).toBeLessThan(1e-6);
    // smoothed curve path now actually changes (legacy returned input)
    const smoothed = smoothEmblemPath(eye, 1);
    expect(smoothed).not.toBe(eye);
    expect((smoothed.match(/L/g) ?? []).length).toBeGreaterThan(20);
  });

  it("plain polygons keep the legacy Chaikin path", () => {
    const poly = "M0 0 L10 0 L10 10 L0 10 Z";
    const out = smoothEmblemPath(poly, 1);
    const pts = out.match(/-?\d+(?:\.\d+)?/g)?.length ?? 0;
    expect(pts).toBeGreaterThan(8); // subdivided from 4 corners
    expect(chaikinSmoothPoints([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }], 1).length).toBe(8);
  });
});

describe("materials + trim + channel packing (T3.2/T5.2/T1.5)", () => {
  it("trim strip: deterministic, feathered alpha, stitch rows present", () => {
    const a = trimStripData(1024, 128);
    const b = trimStripData(1024, 128);
    expect(Buffer.from(a.albedo.data).equals(Buffer.from(b.albedo.data))).toBe(true);
    const d = a.albedo.data;
    const W = 1024;
    // corners transparent (feather), centre ridge opaque
    expect(d[3]).toBe(0);
    const mid = (64 * W + 512) * 4;
    expect(d[mid + 3]).toBe(255);
    // stitch row darkening exists somewhere in row v~0.27
    let minShade = 255;
    for (let x = 0; x < W; x++) {
      const v = Math.round(0.27 * 127);
      minShade = Math.min(minShade, d[(v * W + x) * 4]!);
    }
    expect(minShade).toBeLessThan(200);
    // normal map is a valid tangent-space field (blue-dominant)
    expect(a.normal.data[(64 * W + 512) * 4 + 2]).toBeGreaterThan(200);
  });

  it("preset normal maps are seeded-deterministic and differ per preset", () => {
    for (const id of Object.keys(MATERIAL_PRESETS) as (keyof typeof MATERIAL_PRESETS)[]) {
      const a = presetNormalData(id, 128, 66);
      const b = presetNormalData(id, 128, 66);
      expect(Buffer.from(a.data).equals(Buffer.from(b.data))).toBe(true);
      const c = presetNormalData(id, 128, 67);
      expect(Buffer.from(a.data).equals(Buffer.from(c.data))).toBe(false);
    }
  });

  it("packMaskChannels packs R/G/B + coverage alpha", () => {
    const r = new Uint8Array([255, 0, 10]);
    const g = new Uint8Array([0, 200, 0]);
    const b = new Uint8Array([0, 0, 30]);
    const out = packMaskChannels({ r, g, b }, 3, 1);
    expect([...out.slice(0, 4)]).toEqual([255, 0, 0, 255]);
    expect([...out.slice(4, 8)]).toEqual([0, 200, 0, 200]);
    expect([...out.slice(8, 12)]).toEqual([10, 0, 30, 40]);
  });
});

describe("bake cache (T4.1)", () => {
  it("hits return the same value; cloneOnHit protects masters", () => {
    const cache = new BakeCache<{ n: number }>();
    let builds = 0;
    const v1 = cache.getOrBuild("k1", () => ({ n: ++builds }));
    const v2 = cache.getOrBuild("k1", () => ({ n: ++builds }));
    expect(v1).toBe(v2);
    expect(builds).toBe(1);
    expect(cache.stats()).toMatchObject({ hits: 1, misses: 1, builds: 1 });
    const v3 = cache.getOrBuild("k2", () => ({ n: ++builds }), {
      cloneOnHit: (v) => ({ ...v }),
    });
    v3.n = 999;
    const v4 = cache.getOrBuild("k2", () => ({ n: ++builds }), {
      cloneOnHit: (v) => ({ ...v }),
    });
    expect(v4.n).not.toBe(999);
    expect(hashParts(["a", 1, true])).toBe(hashParts(["a", 1, true]));
    expect(hashParts(["a", 1])).not.toBe(hashParts(["a", 2]));
  });
});

describe("surface probes: UV, curvature, overlap (T3.3/T3.4/T5.3)", () => {
  it.each(["superhero-male", "superhero-female"] as BaseId[])(
    "%s base UVs measured (spike input)",
    (id) => {
      const { plan } = loaded.get(id)!;
      const u = probeUv(plan.sources[0]!.geo);
      expect(u.hasUv).toBe(true);
      expect(u.degenerateUvTris / u.triangles).toBeLessThan(0.01);
      // measured CV ~0.8-0.9: usable for subtle detail, marginal for
      // fine UV-painted seams (documented stage-2 deferral)
      expect(u.texelDensityCv).toBeGreaterThan(0.3);
      expect(u.texelDensityCv).toBeLessThan(1.5);
    },
  );

  it("vertex curvature reads convex-positive on a sphere", () => {
    const geo = new THREE.SphereGeometry(1, 24, 16);
    geo.computeVertexNormals();
    const curv = vertexCurvature(geo);
    let pos = 0;
    let sum = 0;
    for (const c of curv) {
      sum += c;
      if (c > 0) pos++;
    }
    expect(pos / curv.length).toBeGreaterThan(0.8);
    expect(sum / curv.length).toBeGreaterThan(0.2);
  });

  it("cape vs bodysuit shoulder overlap is probed (batman params)", () => {
    const { plan } = loaded.get("superhero-male")!;
    const spine03 = plan.pos("spine_03")!;
    const mount = spine03.clone().add(new THREE.Vector3(0, 0.159 + 0.075, -0.182));
    const cape = drapeCapeGeometry(
      {
        length: 1.32,
        topWidth: 0.64,
        bottomWidth: 1.45,
        scallops: 7,
        foldDepth: 0.08,
        flarePow: 0.85,
        scallopDepth: 0.11,
        backCurve: 0.17,
        billow: 1.15,
        shoulderDroop: 0.05,
      },
      plan,
      mount,
    );
    // drape geometry is mount-local; translate to rest-world for the probe
    cape.translate(mount.x, mount.y, mount.z);
    const suit = buildGarment(plan, { kind: "bodysuit", mask: () => 1, offset: 0.006 });
    const suitGeo = suit.shells[0]!.geo;
    const probe = probeOverlap(cape, suitGeo, {
      epsMm: 3,
      region: { centre: spine03, radius: 0.32 },
    });
    // measured gate set after first run (see console in test output);
    // the probe itself is the deliverable: finite, shoulder verts only
    expect(probe.verts).toBeGreaterThan(10);
    expect(Number.isFinite(probe.overlapPct)).toBe(true);
    expect(Number.isFinite(probe.penetratingPct)).toBe(true);
    // console.log for the ledger numbers
    console.log(
      `CAPE OVERLAP batman: verts=${probe.verts} overlap%=${probe.overlapPct.toFixed(1)} penetrating%=${probe.penetratingPct.toFixed(1)} min=${probe.minDistMm.toFixed(1)}mm mean=${probe.meanDistMm.toFixed(1)}mm`,
    );
    expect(probe.penetratingPct).toBeLessThan(20);
  });
});
