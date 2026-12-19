import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it } from "vitest";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadBase } from "./helpers";
import { buildGarment, bodysuitGeometry } from "../garment";
import { drapeCapeGeometry } from "../cloth";
import { probeOverlap } from "../probe";
import { medallionGeometry, buckleRectGeometry } from "../sculpt";
import { hairMassGarmentSpec, measureHeadTop, necklineCover } from "../garment";

(globalThis as unknown as Record<string, unknown>).self = globalThis;

function domBoneNames(geo: THREE.BufferGeometry, names: string[]): string[] {
  const si = geo.getAttribute("skinIndex")!;
  const sw = geo.getAttribute("skinWeight")!;
  const out: string[] = [];
  for (let i = 0; i < si.count; i++) {
    let dom = -1, w = -1;
    for (let k = 0; k < si.itemSize; k++) {
      const ww = sw.getComponent(i, k);
      if (ww > w) { w = ww; dom = si.getComponent(i, k); }
    }
    out.push(names[dom] ?? "");
  }
  return out;
}

function pct(sorted: number[], q: number) {
  if (!sorted.length) return NaN;
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]!;
}

async function loadGlbGeo(rel: string): Promise<THREE.BufferGeometry> {
  const path = fileURLToPath(new URL(`../../../public/${rel}`, import.meta.url));
  const data = readFileSync(path);
  const gltf = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer, "",
  );
  let geo: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((o) => { if (!geo && (o as THREE.Mesh).isMesh) geo = (o as THREE.Mesh).geometry; });
  if (!geo) throw new Error("no mesh " + rel);
  return geo;
}

describe("restart probe (temporary)", () => {
  it("head + asset hair azimuth bins, both bases", async () => {
    for (const baseId of ["superhero-male", "superhero-female"] as const) {
      const { plan } = await loadBase(baseId);
      const H = plan.pos("Head")!;
      const hs = plan.headScale;
      console.log(`HEAD ${baseId} H=${H.toArray().map((n) => n.toFixed(3))} hs=${hs.toFixed(3)} neck=${plan.pos("neck_01")!.toArray().map((n) => n.toFixed(3))} spine03=${plan.pos("spine_03")!.toArray().map((n) => n.toFixed(3))}`);
      // collect dominant-Head verts rel Head, in hs units
      const bins = new Map<string, { y: number[]; r: number; x: number; z: number }[]>();
      const all: THREE.Vector3[] = [];
      for (const src of plan.sources) {
        const dom = domBoneNames(src.geo, src.boneNames);
        const pos = src.geo.getAttribute("position")!;
        for (let i = 0; i < pos.count; i++) {
          if (dom[i] !== "Head") continue;
          const v = new THREE.Vector3().fromBufferAttribute(pos, i).sub(H).multiplyScalar(1 / hs);
          all.push(v);
        }
      }
      const bb = new THREE.Box3();
      for (const v of all) bb.expandByPoint(v);
      console.log(` headVerts=${all.length} bounds x[${bb.min.x.toFixed(3)},${bb.max.x.toFixed(3)}] y[${bb.min.y.toFixed(3)},${bb.max.y.toFixed(3)}] z[${bb.min.z.toFixed(3)},${bb.max.z.toFixed(3)}]`);
      // azimuth bins (front=0,+z; right side x-? measure both) 22.5deg
      for (let b = -8; b < 8; b++) {
        const lo = b * 22.5, hi = lo + 22.5;
        const ys: number[] = []; let xmax = 0, zmax = -9;
        for (const v of all) {
          const az = (Math.atan2(v.x, v.z) * 180) / Math.PI; // 0 front, +90 = +x side, 180 back
          if (az < lo || az >= hi) continue;
          if (Math.hypot(v.x, v.z) < 0.03) continue;
          ys.push(v.y); xmax = Math.max(xmax, Math.abs(v.x)); zmax = Math.max(zmax, v.z);
        }
        ys.sort((a, c) => a - c);
        if (ys.length) console.log(`  az[${lo},${hi}) n=${ys.length} yMin=${ys[0]!.toFixed(3)} yP10=${pct(ys, .1).toFixed(3)} yP50=${pct(ys, .5).toFixed(3)} yMax=${ys[ys.length-1]!.toFixed(3)} |x|max=${xmax.toFixed(3)} zmax=${zmax.toFixed(3)}`);
      }
      // front face landmarks: verts near x=0 plane front: max z per y bin (skin front profile)
      console.log(" front skin profile (|x|<0.02, max z+ per y bin):");
      for (let yb = -0.05; yb < 0.21; yb += 0.015) {
        let zm = -9, n = 0;
        for (const v of all) {
          if (Math.abs(v.x) < 0.02 && v.y >= yb && v.y < yb + 0.015) { zm = Math.max(zm, v.z); n++; }
        }
        if (n) console.log(`   y[${yb.toFixed(3)},${(yb+0.015).toFixed(3)}) n=${n} zmax=${zm.toFixed(3)}`);
      }
      // asset hairstyles per azimuth (male only here)
      if (baseId === "superhero-male") {
        for (const f of ["hair-simple-parted.glb", "hair-buzzed.glb", "hair-long.glb"]) {
          const geo = await loadGlbGeo(`models/hair/${f}`);
          const pos = geo.getAttribute("position")!;
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i < pos.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).sub(H).multiplyScalar(1 / hs));
          const b2 = new THREE.Box3(); for (const v of pts) b2.expandByPoint(v);
          console.log(` ASSET ${f} verts=${pts.length} bounds x[${b2.min.x.toFixed(3)},${b2.max.x.toFixed(3)}] y[${b2.min.y.toFixed(3)},${b2.max.y.toFixed(3)}] z[${b2.min.z.toFixed(3)},${b2.max.z.toFixed(3)}]`);
          for (const [lo, hi, label] of [[-11.25, 11.25, "front"], [78.75, 101.25, "+xside"], [-101.25, -78.75, "-xside"], [168.75, 191.25, "back"], [33.75, 56.25, "front+x"], [-56.25, -33.75, "front-x"]] as const) {
            const ys: number[] = [];
            for (const v of pts) {
              let az = (Math.atan2(v.x, v.z) * 180) / Math.PI;
              if (label === "back" && az < 0) az += 360;
              if (label === "back" && az > 180) az -= 360;
              const a2 = label === "back" ? az + (az < 0 ? 360 : 0) : az;
              const inBin = label === "back" ? a2 >= lo && a2 < hi : az >= lo && az < hi;
              if (inBin) ys.push(v.y);
            }
            ys.sort((a, c) => a - c);
            if (ys.length) console.log(`   ${label} n=${ys.length} yMin=${ys[0]!.toFixed(3)} yP10=${pct(ys,.1).toFixed(3)} yP50=${pct(ys,.5).toFixed(3)}`);
          }
        }
      }
    }
  }, 180_000);

  it("neckline boundary + trap region azimuths", async () => {
    const { plan, skeleton } = await loadBase("superhero-male");
    const neck = plan.pos("neck_01")!;
    const spine03 = plan.pos("spine_03")!;
    const head = plan.pos("Head")!;
    console.log(`NECK neck=${neck.toArray().map((n) => n.toFixed(3))} spine03y=${spine03.y.toFixed(3)} headY=${head.y.toFixed(3)}`);
    // current bodysuit kept boundary: max y kept per azimuth bin (rel neck axis, ring band near neck)
    const suit = bodysuitGeometry(plan.sources[0]!.geo, skeleton, 0.006);
    const sp = suit.getAttribute("position")!;
    const idx = suit.getIndex()!;
    const keptYs = new Map<string, number[]>();
    const v = new THREE.Vector3();
    const used = new Set<number>();
    for (let i = 0; i < idx.count; i++) used.add(idx.getX(i));
    for (const i of used) {
      v.fromBufferAttribute(sp, i);
      const dy = v.y - neck.y;
      if (dy < -0.06 || dy > 0.14) continue;
      const rad = Math.hypot(v.x - neck.x, v.z - neck.z);
      if (rad < 0.02 || rad > 0.30) continue;
      const az = Math.round(((Math.atan2(v.x - neck.x, v.z - neck.z) * 180) / Math.PI + 180) / 30) * 30 - 180;
      const key = `${az}`;
      if (!keptYs.has(key)) keptYs.set(key, []);
      keptYs.get(key)!.push(v.y);
    }
    for (const [k, ys] of [...keptYs.entries()].sort((a, b) => Number(a[0]) - Number(b[0]))) {
      ys.sort((a, c) => a - c);
      console.log(`  suitKept az=${k} n=${ys.length} yMax=${ys[ys.length-1]!.toFixed(3)} yP90=${pct(ys,.9).toFixed(3)} relNeckYmax=${(ys[ys.length-1]! - neck.y).toFixed(3)} relSpine03=${(ys[ys.length-1]! - spine03.y).toFixed(3)}`);
    }
    // skin trap surface: all source verts in band, y per azimuth at given radius rings
    for (const [rLo, rHi] of [[0.05, 0.09], [0.09, 0.13], [0.13, 0.18], [0.18, 0.24]] as const) {
      const bins = new Map<string, number[]>();
      for (const src of plan.sources) {
        const pos = src.geo.getAttribute("position")!;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          const rad = Math.hypot(v.x - neck.x, v.z - neck.z);
          if (rad < rLo || rad >= rHi) continue;
          if (v.y < spine03.y - 0.02 || v.y > head.y) continue;
          const az = Math.round(((Math.atan2(v.x - neck.x, v.z - neck.z) * 180) / Math.PI + 180) / 45) * 45 - 180;
          const key = `${az}`;
          if (!bins.has(key)) bins.set(key, []);
          bins.get(key)!.push(v.y);
        }
      }
      const parts = [...bins.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([k, ys]) => {
        ys.sort((a, c) => a - c);
        return `az${k}:max${ys[ys.length-1]!.toFixed(3)}/p50${pct(ys,.5).toFixed(3)}(n${ys.length})`;
      });
      console.log(` skin ring r[${rLo},${rHi}): ${parts.join(" ")}`);
    }
  }, 180_000);

  it("hair shell subdivision + edge waviness", async () => {
    const { plan } = await loadBase("superhero-male");
    const { head, hs, topHs } = measureHeadTop(plan);
    console.log(`HAIR topHs=${topHs.toFixed(3)} hs=${hs.toFixed(3)}`);
    for (const sub of [0, 1, 2, 3]) {
      const t0 = Date.now();
      const built = buildGarment(plan, hairMassGarmentSpec(plan, { subdivide: sub }));
      const geo = built.shells[0]!.geo;
      const idx = geo.getIndex()!;
      const used = new Set<number>();
      for (let i = 0; i < idx.count; i++) used.add(idx.getX(i));
      const pos = geo.getAttribute("position")!;
      // front edge waviness: verts az<18deg, min yFrac per 6mm x-bin
      const bins = new Map<number, number>();
      const v = new THREE.Vector3();
      for (const i of used) {
        v.fromBufferAttribute(pos, i).sub(head).multiplyScalar(1 / hs);
        const az = Math.abs((Math.atan2(v.x, v.z) * 180) / Math.PI);
        if (az > 18) continue;
        const bin = Math.round(v.x / 0.006);
        const yf = v.y / topHs;
        bins.set(bin, Math.min(bins.get(bin) ?? 9, yf));
      }
      const mins = [...bins.values()].sort((a, b) => a - b);
      const med = mins[Math.floor(mins.length / 2)]!;
      const wav = mins.map((m) => Math.abs(m - med)).sort((a, b) => a - b);
      const p90wav = wav[Math.floor(wav.length * 0.9)]!;
      console.log(`HAIR sub${sub}: tris=${idx.count / 3} usedVerts=${used.size} buildMs=${Date.now() - t0} frontBins=${mins.length} edgeMinYFracMed=${med.toFixed(3)} wavP90=${p90wav.toFixed(4)} (${(p90wav * topHs * hs * 1000).toFixed(1)}mm)`);
    }
  }, 600_000);

  it("neckline boundary per azimuth", async () => {
    const { plan } = await loadBase("superhero-male");
    const neck = plan.pos("neck_01")!;
    const spine03 = plan.pos("spine_03")!;
    const measure = (label: string, spec: Parameters<typeof buildGarment>[1]) => {
      const built = buildGarment(plan, spec);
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
        if (rad < 0.02 || rad > 0.30) continue;
        const dy = v.y - neck.y;
        if (dy < -0.10 || dy > 0.10) continue;
        const az = Math.round((((Math.atan2(v.x - neck.x, v.z - neck.z) * 180) / Math.PI) + 180) / 30) * 30 - 180;
        if (!bins.has(az)) bins.set(az, []);
        bins.get(az)!.push(v.y - spine03.y);
      }
      const parts = [...bins.entries()].sort((a, b) => a[0] - b[0]).map(([az, ys]) => {
        ys.sort((a, b) => a - b);
        return `az${az}:${ys[Math.floor(ys.length * 0.95)]!.toFixed(3)}(n${ys.length})`;
      });
      console.log(`NECK ${label}: ${parts.join(" ")}`);
    };
    measure("legacy sub0", { kind: "bodysuit", mask: () => 1, offset: 0.006 });
    measure("neckline sub0", { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(plan, {}) });
    measure("neckline sub1", { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(plan, {}), subdivide: 1 });
    measure("neckline sub2", { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(plan, {}), subdivide: 2 });
    // R8 teeth metric: boundary verts (single-use edges) in the neck
    // region, sorted by azimuth; residual vs centred moving average
    // (window 7) of boundary height — p90 |resid| in mm.
    const teeth = (label: string, spec: Parameters<typeof buildGarment>[1]) => {
      const built = buildGarment(plan, spec);
      const geo = built.shells[0]!.geo;
      const idx = geo.getIndex()!;
      const edgeUse = new Map<string, number>();
      // weld-aware: edge identity by rounded position keys so mirrored
      // seam-duplicate verts don't read as boundary (smoothPositions
      // uses the same convention)
      const posAttr0 = geo.getAttribute("position")!;
      const pk: string[] = [];
      const pv0 = new THREE.Vector3();
      for (let i = 0; i < posAttr0.count; i++) {
        pv0.fromBufferAttribute(posAttr0, i);
        pk.push(`${Math.round(pv0.x * 1e4)},${Math.round(pv0.y * 1e4)},${Math.round(pv0.z * 1e4)}`);
      }
      const ekey = (a: number, b: number) => {
        const ka = pk[a]!, kb = pk[b]!;
        return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      };
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
        for (const k of [ekey(a, b), ekey(b, c), ekey(c, a)]) edgeUse.set(k, (edgeUse.get(k) ?? 0) + 1);
      }
      const boundary = new Set<number>();
      {
        const seen = new Map<string, [number, number]>();
        for (let i = 0; i < idx.count; i += 3) {
          const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
          for (const [x, y] of [[a, b], [b, c], [c, a]] as const) {
            const k = ekey(x, y);
            if (!seen.has(k)) seen.set(k, [x, y]);
          }
        }
        for (const [k, n] of edgeUse) {
          if (n !== 1) continue;
          const pair = seen.get(k);
          if (pair) { boundary.add(pair[0]); boundary.add(pair[1]); }
        }
      }
      const pos = geo.getAttribute("position")!;
      const v = new THREE.Vector3();
      const pts: { az: number; y: number }[] = [];
      for (const i of boundary) {
        v.fromBufferAttribute(pos, i);
        const rad = Math.hypot(v.x - neck.x, v.z - neck.z);
        if (rad < 0.02 || rad > 0.22) continue;
        const dy = v.y - spine03.y;
        if (dy < 0.12 || dy > 0.28) continue;
        pts.push({ az: Math.atan2(v.x - neck.x, v.z - neck.z), y: v.y });
      }
      pts.sort((p, q) => p.az - q.az);
      const resid: number[] = [];
      const W = 7;
      for (let i = 0; i < pts.length; i++) {
        let s = 0, n = 0;
        for (let j = -((W - 1) / 2); j <= (W - 1) / 2; j++) {
          const q = pts[(i + j + pts.length) % pts.length]!;
          if (Math.abs(q.az - pts[i]!.az) > Math.PI) continue;
          s += q.y; n++;
        }
        resid.push(Math.abs(pts[i]!.y - s / n) * 1000);
      }
      resid.sort((a, b) => a - b);
      const q = (f: number) => resid[Math.min(resid.length - 1, Math.floor(f * resid.length))]!.toFixed(2);
      console.log(`TEETH ${label}: boundaryN=${pts.length} p50=${q(0.5)}mm p90=${q(0.9)}mm max=${resid[resid.length - 1]!.toFixed(2)}mm`);
    };
    teeth("neckline sub1 (state)", { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(plan, {}), subdivide: 1 });
    teeth("neckline sub1 bs2", { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(plan, {}), subdivide: 1, boundarySmooth: 2 });
    teeth("neckline sub1 bs3", { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(plan, {}), subdivide: 1, boundarySmooth: 3 });
    teeth("neckline sub1 bs5", { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(plan, {}), subdivide: 1, boundarySmooth: 5 });
    teeth("neckline sub2", { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(plan, {}), subdivide: 2 });
    teeth("neckline sub2 bs3", { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(plan, {}), subdivide: 2, boundarySmooth: 3 });
    // female parity spot-check at sub1
    const fem = await loadBase("superhero-female");
    const fneck = fem.plan.pos("neck_01")!;
    const fspine = fem.plan.pos("spine_03")!;
    const built = buildGarment(fem.plan, { kind: "bodysuit", mask: () => 1, offset: 0.006, topCut: necklineCover(fem.plan, {}), subdivide: 1 });
    const geo = built.shells[0]!.geo;
    const idx = geo.getIndex()!;
    const used = new Set<number>();
    for (let i = 0; i < idx.count; i++) used.add(idx.getX(i));
    const pos = geo.getAttribute("position")!;
    const v = new THREE.Vector3();
    const bins = new Map<number, number>();
    for (const i of used) {
      v.fromBufferAttribute(pos, i);
      const rad = Math.hypot(v.x - fneck.x, v.z - fneck.z);
      if (rad < 0.02 || rad > 0.30) continue;
      const az = Math.round((((Math.atan2(v.x - fneck.x, v.z - fneck.z) * 180) / Math.PI) + 180) / 45) * 45 - 180;
      bins.set(az, Math.max(bins.get(az) ?? -9, v.y - fspine.y));
    }
    console.log(`NECK female sub1 maxY: ${[...bins.entries()].sort((a, b) => a[0] - b[0]).map(([az, y]) => `az${az}:${y.toFixed(3)}`).join(" ")}`);
  }, 600_000);

  it("cape overlap variants (superman params)", async () => {
    const { plan } = await loadBase("superhero-male");
    const spine03 = plan.pos("spine_03")!;
    const suit = buildGarment(plan, { kind: "bodysuit", mask: () => 1, offset: 0.006 });
    const suitGeo = suit.shells[0]!.geo;
    const base = {
      length: 1.16, topWidth: 0.46, bottomWidth: 0.8, scallops: 0, foldDepth: 0.055,
      flarePow: 0.92, backCurve: 0.1, billow: 1.1, shoulderDroop: 0.05, cornerDrop: 0.04, topCurve: 0.03,
      shoulderWrap: 0.16,
    };
    const variants: [string, Partial<typeof base>, number, number][] = [
      ["baseline(state)", {}, 0.03, 0],
      ["topCurve0", { topCurve: 0 }, 0.03, 0],
      ["topCurve.06", { topCurve: 0.06 }, 0.03, 0],
      ["droop0", { shoulderDroop: 0 }, 0.03, 0],
      ["droop.1", { shoulderDroop: 0.1 }, 0.03, 0],
      ["mountY0", {}, 0, 0],
      ["mountY.06", {}, 0.06, 0],
      ["mountZ-.03", {}, 0.03, -0.03],
      ["mountZ+.02", {}, 0.03, 0.02],
      ["backCurve.25", { backCurve: 0.25 }, 0.03, 0],
      ["billow.4", { billow: 0.4 }, 0.03, 0],
      ["billow2", { billow: 2 }, 0.03, 0],
      ["topW.38", { topWidth: 0.38 }, 0.03, 0],
      ["topW.54", { topWidth: 0.54 }, 0.03, 0],
      ["comboZ-+.03+.06tc.06d0", { topCurve: 0.06, shoulderDroop: 0 }, 0.06, -0.03],
      ["combo mountZ-.05", { topCurve: 0.06, shoulderDroop: 0 }, 0.03, -0.05],
      ["combo mountZ-.08 tc.09", { topCurve: 0.09, shoulderDroop: 0 }, 0.03, -0.08],
      ["wrap.10", { shoulderWrap: 0.1 }, 0.03, 0],
      ["wrap.05", { shoulderWrap: 0.05 }, 0.03, 0],
      ["wrap0", { shoulderWrap: 0 }, 0.03, 0],
      ["wrap.10 mz-.03", { shoulderWrap: 0.1 }, 0.03, -0.03],
      ["wrap.05 mz-.03", { shoulderWrap: 0.05 }, 0.03, -0.03],
      ["wrap0 mz-.03", { shoulderWrap: 0 }, 0.03, -0.03],
      ["wrap.05 mz-.03 tc.06", { shoulderWrap: 0.05, topCurve: 0.06 }, 0.03, -0.03],
      ["wrap.05 mz-.02 tc.05 dr.02", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, 0.03, -0.02],
      ["wrap.08 mz-.02 tc.05", { shoulderWrap: 0.08, topCurve: 0.05 }, 0.03, -0.02],
      ["w.05 mY0 mZ0 tc.05", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, 0, 0],
      ["w.05 mY0 mZ+.02 tc.05", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, 0, 0.02],
      ["w.05 mY0 mZ+.04 tc.05", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, 0, 0.04],
      ["w.05 mY-.03 mZ+.02 tc.05", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, -0.03, 0.02],
      ["w.05 mY-.03 mZ0 tc.05", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, -0.03, 0],
      ["w.08 mY0 mZ+.02 tc.06", { shoulderWrap: 0.08, topCurve: 0.06, shoulderDroop: 0.02 }, 0, 0.02],
      ["w.05 mY-.015 mZ+.03 tc.06 dr.04", { shoulderWrap: 0.05, topCurve: 0.06, shoulderDroop: 0.04 }, -0.015, 0.03],
    ];
    // continuation probe (R7): pinned top-row distance to the suit —
    // the side-view float the region-mean hides. Nearest suit vertex
    // (prefiltered near spine03) per top-row cape vert (rows 0-1).
    const suitPos = suitGeo.getAttribute("position")!;
    const suitNear: number[] = [];
    for (let i = 0; i < suitPos.count; i++) {
      const x = suitPos.getX(i), y = suitPos.getY(i), z = suitPos.getZ(i);
      if (Math.hypot(x - spine03.x, y - spine03.y, z - spine03.z) < 0.55) suitNear.push(x, y, z);
    }
    const topDistMm = (c: THREE.Vector3[]) => {
      const ds: number[] = [];
      for (const v of c) {
        let best = Infinity;
        for (let i = 0; i < suitNear.length; i += 3) {
          const dx = v.x - suitNear[i]!, dy = v.y - suitNear[i + 1]!, dz = v.z - suitNear[i + 2]!;
          const d = dx * dx + dy * dy + dz * dz;
          if (d < best) best = d;
        }
        ds.push(Math.sqrt(best) * 1000);
      }
      ds.sort((a, b) => a - b);
      const mean = ds.reduce((s, n) => s + n, 0) / ds.length;
      return { min: ds[0]!, med: ds[Math.floor(ds.length / 2)]!, mean };
    };
    const r7Variants: [string, Partial<typeof base> & { seatTop?: number; seatLift?: number }, number, number][] = [
      ["state(w.05 mY.03 mZ-.02)", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, 0.03, -0.02],
      ["w.05 mY-.03 mZ0", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, -0.03, 0],
      ["w.05 mY-.02 mZ-.01", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, -0.02, -0.01],
      ["w.05 mY0 mZ-.01", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02 }, 0, -0.01],
      ["state+billow.5", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02, billow: 0.5 }, 0.03, -0.02],
      ["state+billow.5 bc.05", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02, billow: 0.5, backCurve: 0.05 }, 0.03, -0.02],
      ["mY-.03mZ0+billow.5 bc.05", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02, billow: 0.5, backCurve: 0.05 }, -0.03, 0],
      ["mY-.03mZ0+billow.8 bc.07", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02, billow: 0.8, backCurve: 0.07 }, -0.03, 0],
      ["seatTop state-mount", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02, seatTop: 1 }, 0.03, -0.02],
      ["seatTop mY-.03mZ0", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02, seatTop: 1 }, -0.03, 0],
      ["seatTop lift.012", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02, seatTop: 1, seatLift: 0.012 }, 0.03, -0.02],
      ["seatTop billow.65", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02, seatTop: 1, billow: 0.65 }, 0.03, -0.02],
      ["seatTop billow.4", { shoulderWrap: 0.05, topCurve: 0.05, shoulderDroop: 0.02, seatTop: 1, billow: 0.4 }, 0.03, -0.02],
    ];
    for (const [label, patch, mY, mZ] of r7Variants) {
      const mount = spine03.clone().add(new THREE.Vector3(0, 0.159 + mY, -0.182 + mZ));
      const cape = drapeCapeGeometry({ ...base, ...patch }, plan, mount);
      cape.translate(mount.x, mount.y, mount.z);
      const p = probeOverlap(cape, suitGeo, { epsMm: 3, region: { centre: spine03, radius: 0.34 } });
      const pos = cape.getAttribute("position")!;
      const topVerts: THREE.Vector3[] = [];
      for (let i = 0; i < 42; i++) topVerts.push(new THREE.Vector3().fromBufferAttribute(pos, i));
      const centreTop = topVerts[10]!;
      const td = topDistMm(topVerts);
      const cd = topDistMm([centreTop]);
      console.log(`TOP ${label}: pen%=${p.penetratingPct.toFixed(1)} min=${p.minDistMm.toFixed(1)} mean=${p.meanDistMm.toFixed(1)} | topRow min=${td.min.toFixed(1)} med=${td.med.toFixed(1)} mean=${td.mean.toFixed(1)} centre=${cd.min.toFixed(1)}`);
    }
    for (const [label, patch, mY, mZ] of variants) {
      const mount = spine03.clone().add(new THREE.Vector3(0, 0.159 + mY, -0.182 + mZ));
      const cape = drapeCapeGeometry({ ...base, ...patch }, plan, mount);
      cape.translate(mount.x, mount.y, mount.z);
      const p = probeOverlap(cape, suitGeo, { epsMm: 3, region: { centre: spine03, radius: 0.34 } });
      console.log(`CAPE ${label}: verts=${p.verts} pen%=${p.penetratingPct.toFixed(1)} (${p.penetratingVerts}) overlap%=${p.overlapPct.toFixed(1)} min=${p.minDistMm.toFixed(1)} mean=${p.meanDistMm.toFixed(1)}`);
    }
    // medallion dims
    for (const [label, g] of [["medallion()", medallionGeometry()], ["medallion(0.052,0.024)", medallionGeometry(0.052, 0.024)], ["hex(0.058,0.028,6)", medallionGeometry(0.058, 0.028, 6)], ["rect", buckleRectGeometry(0.11, 0.078, 0.032)]] as const) {
      g.computeBoundingBox();
      const b = g.boundingBox!;
      console.log(`MED ${label}: x[${b.min.x.toFixed(3)},${b.max.x.toFixed(3)}] y[${b.min.y.toFixed(3)},${b.max.y.toFixed(3)}] z[${b.min.z.toFixed(3)},${b.max.z.toFixed(3)}]`);
    }
  }, 300_000);
});
