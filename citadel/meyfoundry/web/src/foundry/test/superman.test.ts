import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { PIECES } from "@/lib/pieces";
import { buildCatalog } from "../catalog";
import { rankParts } from "../match";
import { bootGarmentSpec, buildGarment, necklineCover, tintNamedMesh, trunksGarmentSpec } from "../garment";
import { probeGeometry, probeMask, probeOverlap } from "../probe";
import { drapeCapeGeometry } from "../cloth";
import { loadBase } from "./helpers";
import { loadCharacterState } from "../validate";

/**
 * Round-3 generation-gap systems: trunks/shorts shell (garment.ts
 * trunksGarmentSpec), two-tone s-shield emblem recipe, matcher
 * coverage for the loop-1 gaps. Probe numbers are the loop-1
 * evidence encoded: pre-subdivide kept tris, subdivide-2 spike
 * clearance, both-bases shells.
 */
describe("round-3 trunks/shorts system", () => {
  it("mask keeps the hip region and trims the thigh (probe)", async () => {
    const { plan } = await loadBase("superhero-male");
    const spec = trunksGarmentSpec(plan, {});
    const mp = probeMask(plan.sources, spec.mask, spec.edgeThreshold ?? 0.45);
    // loop-1 probe: kept=398, coveredVerts=264 of 7281 (hip band only)
    expect(mp.keptTris).toBeGreaterThan(300);
    expect(mp.coveredVerts).toBeGreaterThan(200);
    expect(mp.keptTris).toBeLessThan(900);
  });

  it("built shells are clean at subdivide 3 (probe)", async () => {
    const { plan } = await loadBase("superhero-male");
    const built = buildGarment(plan, trunksGarmentSpec(plan, {}));
    expect(built.shells.length).toBeGreaterThan(0);
    for (const sh of built.shells) {
      const p = probeGeometry(sh.geo);
      expect(p.triangles).toBeGreaterThan(4000);
      expect(p.spikes).toBe(0);
      expect(p.maxEdgeLength).toBeLessThan(0.025);
      expect(p.zeroWeightVerts).toBe(0);
      expect(p.badWeightSums).toBe(0);
    }
    // subdivide-3 extraction is slow (64x source tris): explicit budget
  }, 120_000);

  it("spec builds on the female base too (parity)", async () => {
    const { plan } = await loadBase("superhero-female");
    const built = buildGarment(plan, trunksGarmentSpec(plan, {}));
    expect(built.shells.length).toBeGreaterThan(0);
    expect(built.shells[0]!.geo.getIndex()!.count).toBeGreaterThan(0);
  }, 120_000);
});

describe("round-3 brow system (bare-face gap)", () => {
  it("tintNamedMesh tints the rig Eyebrows mesh on both bases", async () => {
    for (const baseId of ["superhero-male", "superhero-female"] as const) {
      const { root } = await loadBase(baseId);
      expect(tintNamedMesh(root, "Eyebrows", "#171310")).toBe(1);
      let hex = "";
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.name === "Eyebrows") {
          hex = ((m.material as THREE.MeshStandardMaterial).color).getHexString();
        }
      });
      expect(hex).toBe("171310");
      // unknown mesh names are a no-op, not an error
      expect(tintNamedMesh(root, "NoSuchMesh", "#171310")).toBe(0);
    }
  }, 120_000);

  it("boot superman params keep front-shin clearance over the bodysuit (probe)", async () => {
    const { plan } = await loadBase("superhero-male");
    const { closestPointOnSurface } = await import("../measure");
    const bones = new Set(["calf_r", "calf_l", "foot_r", "foot_l", "ball_r", "ball_l"]);
    let minClear = Infinity, below = 0, total = 0;
    for (const side of ["r", "l"] as const) {
      const spec = bootGarmentSpec(plan, side, {
        shaft: 0.06, smoothing: 1, lift: 0.002, topPoint: 0.05, subdivide: 1,
      })!;
      const built = buildGarment(plan, spec);
      const knee = plan.pos(`calf_${side}`)!;
      const v = new THREE.Vector3();
      for (const sh of built.shells) {
        const pos = sh.geo.getAttribute("position") as THREE.BufferAttribute;
        const used = new Set<number>();
        const ix = sh.geo.getIndex()!;
        for (let i = 0; i < ix.count; i++) used.add(ix.getX(i));
        for (const i of used) {
          v.fromBufferAttribute(pos, i);
          if (v.y > knee.y - 0.02 || v.y < 0.18 || v.z < knee.z) continue;
          const hit = closestPointOnSurface(plan.sources, bones, v);
          if (!hit) continue;
          const clear = v.clone().sub(hit.point).dot(hit.normal) - 0.006;
          total++;
          if (clear < 0) below++;
          minClear = Math.min(minClear, clear);
        }
      }
    }
    expect(total).toBeGreaterThan(30);
    // loop-2 probe: legacy smoothing3 was -3.51mm / 22-below; superman
    // params (smoothing1+lift2mm, sub0) measured +1.84mm / 0-below.
    expect(below).toBe(0);
    expect(minClear).toBeGreaterThan(-0.0015);
  }, 120_000);

  it("boot topPoint raises the front shaft top (probe)", async () => {
    const { plan } = await loadBase("superhero-male");
    const plain = bootGarmentSpec(plan, "r", { shaft: 0.06 })!;
    const pointed = bootGarmentSpec(plan, "r", { shaft: 0.06, topPoint: 0.07 })!;
    const a = probeMask(plan.sources, plain.mask, 0.4);
    const b = probeMask(plan.sources, pointed.mask, 0.4);
    expect(b.keptTris).toBeGreaterThan(a.keptTris);
  });
});

describe("restart round scoop neckline (probe-fixed)", () => {
  it("necklineCover boundary tracks the scoop curve (front deep, sides high)", async () => {
    const { plan } = await loadBase("superhero-male");
    const neck = plan.pos("neck_01")!;
    const spine03 = plan.pos("spine_03")!;
    const boundary = (topCut: ReturnType<typeof necklineCover> | undefined) => {
      const built = buildGarment(plan, {
        kind: "bodysuit", mask: () => 1, offset: 0.006, topCut, subdivide: 1,
      });
      const geo = built.shells[0]!.geo;
      const idx = geo.getIndex()!;
      const used = new Set<number>();
      for (let i = 0; i < idx.count; i++) used.add(idx.getX(i));
      const pos = geo.getAttribute("position")!;
      const v = new THREE.Vector3();
      const bins = new Map<number, number[]>();
      for (const i of used) {
        v.fromBufferAttribute(pos, i);
        const rad = Math.hypot(v.x - neck.x, v.z - neck.z);
        if (rad < 0.02 || rad > 0.3) continue;
        if (v.y - neck.y < -0.1 || v.y - neck.y > 0.1) continue;
        const az = Math.round((((Math.atan2(v.x - neck.x, v.z - neck.z) * 180) / Math.PI) + 180) / 30) * 30 - 180;
        if (!bins.has(az)) bins.set(az, []);
        bins.get(az)!.push(v.y - spine03.y);
      }
      const p95 = (az: number) => {
        const ys = (bins.get(az) ?? []).sort((a, b) => a - b);
        return ys[Math.floor(ys.length * 0.95)]!;
      };
      return { front: p95(0), side: p95(90) };
    };
    const legacy = boundary(undefined);
    const scoop = boundary(necklineCover(plan, { front: 0.155, side: 0.215, back: 0.2 }));
    // probed (restart R5): legacy front p95 0.205 → scoop ~0.158
    expect(scoop.front).toBeLessThan(legacy.front - 0.03);
    expect(scoop.front).toBeGreaterThan(0.12);
    expect(scoop.front).toBeLessThan(0.18);
    expect(scoop.side).toBeGreaterThan(0.19);
    expect(scoop.side).toBeLessThan(0.24);
    expect(scoop.side).toBeGreaterThan(scoop.front + 0.03);
  }, 300_000);

  it("state spec (sub2 + boundarySmooth 3) keeps neckline teeth sub-2.5mm p90", async () => {
    const { plan } = await loadBase("superhero-male");
    const neck = plan.pos("neck_01")!;
    const spine03 = plan.pos("spine_03")!;
    const built = buildGarment(plan, {
      kind: "bodysuit", mask: () => 1, offset: 0.006,
      topCut: necklineCover(plan, { front: 0.155, side: 0.215, back: 0.2 }),
      subdivide: 2, boundarySmooth: 3,
    });
    const geo = built.shells[0]!.geo;
    const idx = geo.getIndex()!;
    const pos = geo.getAttribute("position")!;
    // weld-aware boundary: edge identity by rounded position keys so
    // mirrored seam duplicates don't read as boundary (restart R8)
    const pk: string[] = [];
    const pv = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      pv.fromBufferAttribute(pos, i);
      pk.push(`${Math.round(pv.x * 1e4)},${Math.round(pv.y * 1e4)},${Math.round(pv.z * 1e4)}`);
    }
    const ekey = (a: number, b: number) => {
      const ka = pk[a]!, kb = pk[b]!;
      return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
    };
    const use = new Map<string, number>();
    const firstPair = new Map<string, [number, number]>();
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      for (const [x, y] of [[a, b], [b, c], [c, a]] as const) {
        const k = ekey(x, y);
        use.set(k, (use.get(k) ?? 0) + 1);
        if (!firstPair.has(k)) firstPair.set(k, [x, y]);
      }
    }
    const boundaryVerts = new Set<number>();
    for (const [k, n] of use) {
      if (n !== 1) continue;
      const pair = firstPair.get(k)!;
      boundaryVerts.add(pair[0]); boundaryVerts.add(pair[1]);
    }
    const pts: { az: number; y: number }[] = [];
    for (const i of boundaryVerts) {
      pv.fromBufferAttribute(pos, i);
      const rad = Math.hypot(pv.x - neck.x, pv.z - neck.z);
      if (rad < 0.02 || rad > 0.22) continue;
      const dy = pv.y - spine03.y;
      if (dy < 0.12 || dy > 0.28) continue;
      pts.push({ az: Math.atan2(pv.x - neck.x, pv.z - neck.z), y: pv.y });
    }
    pts.sort((p, q) => p.az - q.az);
    expect(pts.length).toBeGreaterThan(100);
    const resid: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      let s = 0, n = 0;
      for (let j = -3; j <= 3; j++) {
        const q = pts[(i + j + pts.length) % pts.length]!;
        if (Math.abs(q.az - pts[i]!.az) > Math.PI) continue;
        s += q.y; n++;
      }
      resid.push(Math.abs(pts[i]!.y - s / n) * 1000);
    }
    resid.sort((a, b) => a - b);
    // probed (restart R8): state p90 1.69mm / max 3.16mm vs sub1
    // p90 3.47mm / max 10.97mm — bounds leave headroom, catch regressions
    expect(resid[Math.floor(resid.length * 0.9)]!).toBeLessThan(2.5);
    expect(resid[resid.length - 1]!).toBeLessThan(5);
  }, 300_000);
});

describe("restart round cape/shoulder overlap (probe-fixed)", () => {
  it("state cape params measure ~0% penetrating the suit at the shoulders", async () => {
    const { plan } = await loadBase("superhero-male");
    const raw = JSON.parse(
      readFileSync(
        fileURLToPath(new URL("../../../characters/superman/state.json", import.meta.url)),
        "utf8",
      ),
    );
    const capeEntry = raw.garments.find(
      (g: { recipeId: string }) => g.recipeId === "cape-long",
    )!;
    const p = capeEntry.params as Record<string, number>;
    const spine03 = plan.pos("spine_03")!;
    const mount = spine03.clone().add(
      new THREE.Vector3(0, 0.159 + (p.mountY ?? 0), -0.182 + (p.mountZ ?? 0)),
    );
    const cape = drapeCapeGeometry(
      {
        length: p.length, topWidth: p.topWidth, bottomWidth: p.bottomWidth,
        scallops: p.scallops, foldDepth: p.foldDepth, flarePow: p.flarePow,
        backCurve: p.backCurve, billow: p.billow, shoulderDroop: p.shoulderDroop,
        cornerDrop: p.cornerDrop, topCurve: p.topCurve,
        shoulderWrap: p.shoulderWrap, seatTop: p.seatTop,
      },
      plan,
      mount,
    );
    cape.translate(mount.x, mount.y, mount.z);
    const suit = buildGarment(plan, { kind: "bodysuit", mask: () => 1, offset: 0.006 });
    const probe = probeOverlap(cape, suit.shells[0]!.geo, {
      epsMm: 3,
      region: { centre: spine03, radius: 0.34 },
    });
    // restart R4 probe grid: baseline wrap.16/mountZ0 = 18.9% pen;
    // state params (wrap.05, mountZ-.02, topCurve.05, droop.02) = 0.0%
    expect(probe.verts).toBeGreaterThan(50);
    expect(probe.penetratingPct).toBeLessThan(2);
    expect(probe.minDistMm).toBeGreaterThan(0);
  }, 300_000);
});

describe("round-3 relaxed grip curl", () => {
  it("superman targets solve ≤1° and curl<1 relaxes fingertips off the axis", async () => {
    const { shellSourcesFrom } = await import("../garment");
    const { buildMeasurementPlan } = await import("../measure");
    const { distanceToAxis, solveTargetsPose } = await import("../pose/targets");
    const { freshClone, loadBaseScene } = await import("./helpers");
    const raw = JSON.parse(
      readFileSync(
        fileURLToPath(new URL("../../../characters/superman/state.json", import.meta.url)),
        "utf8",
      ),
    );
    const scene = await loadBaseScene("superhero-male");
    const solve = (grips: NonNullable<typeof raw.pose.grips>) => {
      const { root, skeleton, restInv } = freshClone(scene);
      let mesh: THREE.SkinnedMesh | null = null;
      root.traverse((o) => {
        const m = o as THREE.SkinnedMesh;
        if (!mesh && m.isSkinnedMesh && m.skeleton === skeleton) mesh = m;
      });
      const plan = buildMeasurementPlan(skeleton, restInv, shellSourcesFrom(scene, skeleton));
      return solveTargetsPose(root, mesh!, skeleton, plan, raw.pose.targets, grips, {});
    };
    const relaxed = solve(raw.pose.grips);
    expect(relaxed.residuals.rightWristDeg).toBeLessThanOrEqual(1);
    expect(relaxed.residuals.leftWristDeg).toBeLessThanOrEqual(1);
    expect(relaxed.residuals.rightAnkleDeg).toBeLessThanOrEqual(1);
    expect(relaxed.residuals.leftAnkleDeg).toBeLessThanOrEqual(1);
    const full = solve({
      right: { type: "wrap", radius: 0.017, curl: 1 },
      left: { type: "wrap", radius: 0.017, curl: 1 },
    });
    const meanDist = (r: typeof relaxed) => {
      const ds: number[] = [];
      for (const side of ["right", "left"] as const) {
        const g = r.grips[side]!;
        for (const f of ["index", "middle", "ring", "pinky"]) {
          ds.push(distanceToAxis(g.fingertips[f]!, g.centreWorld, g.axisWorld));
        }
      }
      return ds.reduce((a, b) => a + b, 0) / ds.length;
    };
    // relaxed curl (0.45/0.18) leaves fingertips farther from the
    // palm axis than the full fist wrap (curl 1) golden behaviour
    expect(meanDist(relaxed)).toBeGreaterThan(meanDist(full));
  }, 180_000);
});

describe("round-3 matcher + recipe registration", () => {
  it("matcher now covers the loop-1 gaps (trunks / s-shield)", () => {
    const catalog = buildCatalog(PIECES);
    const ids = (q: Parameters<typeof rankParts>[1]) =>
      rankParts(catalog, q).map((r) => r.entry.id);
    expect(ids({ slot: "suit", text: "trunks shorts" })).toContain("trunks-shorts");
    expect(ids({ slot: "emblem", text: "s-shield shield" })).toContain("emblem-s-shield");
    // restart round: matcher covers the generated hair mass intent
    expect(ids({ slot: "mask", text: "slick hair mass generated" })).toContain("hair-mass-slick");
  });

  it("new recipes are registered with wearable kinds", () => {
    const byId = new Map(PIECES.map((p) => [p.id, p]));
    expect(byId.get("trunks-shorts")?.kind).toBe("shorts");
    expect(byId.get("brows-generated")?.kind).toBe("brows");
    expect(byId.get("hair-forecurl")?.kind).toBe("forecurl");
    expect(byId.get("emblem-s-shield")?.kind).toBe("emblem");
    expect(byId.get("emblem-s-shield")?.params?.shape).toBe("s-shield");
    expect(byId.get("hair-mass-slick")?.kind).toBe("hairmass");
  });

  it("superman state loads v2, no bones, ordered garments", () => {
    const raw = JSON.parse(
      readFileSync(
        fileURLToPath(new URL("../../../characters/superman/state.json", import.meta.url)),
        "utf8",
      ),
    ) as Record<string, unknown>;
    const state = loadCharacterState(raw);
    expect(state.garments.map((g) => g.recipeId)).toEqual([
      "suit-white",
      "emblem-s-shield",
      "trunks-shorts",
      "boots-armored",
      "belt-classic",
      "cape-long",
    ]);
    expect(state.pose?.bones).toBeUndefined();
    expect(state.pose?.targets?.rightWrist).toBeDefined();
    expect(state.face.hair?.recipeId).toBe("hair-mass-slick");
  });
});
