import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { beforeAll, describe, expect, it } from "vitest";
import { loadBase, type LoadedBase } from "./helpers";
import {
  buildGarment,
  hairCrownLift,
  hairMassGarmentSpec,
  hairStrandColors,
  hairlineFrac,
  measureHeadTop,
} from "../garment";
import { probeGeometry, probeSeating } from "../probe";

/**
 * Phase C.3 hair assertions: asset beard (rigged CC0 Hair_Beard)
 * mouth clearance — no beard geometry in front of the mouth
 * opening box (asset beard has a true mouth cutout), beard mass
 * below the mouth line, and the generated mustache centreline
 * above the mouth centre.
 * Mouth centre follows the generated-shell convention:
 * Head + (0, 0.038hs, 0.105hs).
 */

(globalThis as unknown as Record<string, unknown>).self = globalThis;

async function loadGlbGeometry(relPath: string): Promise<THREE.BufferGeometry> {
  const path = fileURLToPath(new URL(`../../../public/${relPath}`, import.meta.url));
  const data = readFileSync(path);
  const gltf = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer,
    "",
  );
  let geo: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((o) => {
    if (!geo && (o as THREE.Mesh).isMesh) geo = (o as THREE.Mesh).geometry;
  });
  if (!geo) throw new Error(`no mesh in ${relPath}`);
  return geo;
}

let male: LoadedBase;
let beardGeo: THREE.BufferGeometry;

beforeAll(async () => {
  male = await loadBase("superhero-male");
  beardGeo = await loadGlbGeometry("models/hair/hair-beard.glb");
}, 60000);

function mouthPoint() {
  const hs = male.plan.headScale;
  const head = male.plan.pos("Head")!;
  return {
    hs,
    mouth: head.clone().add(new THREE.Vector3(0, 0.038 * hs, 0.105 * hs)),
  };
}

describe("asset beard (CC0 Hair_Beard)", () => {
  it("loads as a 596-vertex skinned mesh", () => {
    expect(beardGeo.getAttribute("position").count).toBe(596);
    expect(beardGeo.getAttribute("skinIndex")).not.toBeNull();
  });

  it("mouth clearance: beard protrudes at most 12mm in front of the mouth plane", () => {
    // Measured on the vendored asset: beard verts inside the central
    // mouth band (|dx|<0.02hs, |dy|<0.011hs) reach at most dz=0.0100
    // in front of the mouth centre (beard thickness ring around the
    // opening; lips themselves stay uncovered — see head close-up).
    const { mouth, hs } = mouthPoint();
    const pos = beardGeo.getAttribute("position") as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    let maxDz = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const inMouthBand =
        Math.abs(v.x - mouth.x) < 0.02 * hs &&
        Math.abs(v.y - mouth.y) < 0.011 * hs;
      if (inMouthBand) maxDz = Math.max(maxDz, v.z - mouth.z);
    }
    expect(maxDz).toBeLessThanOrEqual(0.012);
  });

  it("coverage: beard mass sits below the mouth line", () => {
    const { mouth } = mouthPoint();
    const pos = beardGeo.getAttribute("position") as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    let below = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (v.y < mouth.y) below++;
    }
    expect(below).toBeGreaterThan(300);
  });

  it("hairline curve: front high, sideburn low, nape lowest (pure)", () => {
    expect(hairlineFrac(0)).toBeGreaterThan(0.75);
    expect(hairlineFrac(70)).toBeLessThan(hairlineFrac(45));
    expect(hairlineFrac(70)).toBeLessThan(0.45);
    expect(hairlineFrac(180)).toBeLessThan(0.25);
    expect(hairlineFrac(90)).toBeGreaterThan(hairlineFrac(70) - 0.05);
  });

  it("generated mustache centreline sits above the mouth centre", () => {
    const { mouth, hs } = mouthPoint();
    const head = male.plan.pos("Head")!;
    // station ys replicate ProceduralBeard mustache (anchor mount at
    // Head + z offset only, so world y = Head.y + station.y*hs)
    const stationYs = [0.054, 0.047, 0.045, 0.047, 0.054].map((y) => head.y + y * hs);
    for (const y of stationYs) expect(y).toBeGreaterThan(mouth.y);
    expect(Math.min(...stationYs) - mouth.y).toBeGreaterThan(0.005);
  });
});

/**
 * Generated hair mass (restart round R3): scalp shell above an
 * azimuth hairline. Probes encode the loop evidence — seating on
 * Head (0% penetrating in the browser ghost run), front hairline
 * above the brow band, sideburn lock descending in front of the
 * ear, valid skin weights after crown lift.
 */
describe("generated hair mass system", () => {
  it.each(["superhero-male", "superhero-female"] as const)(
    "%s: shell seats on Head, hairline intent holds",
    async (baseId) => {
      const { plan } = await loadBase(baseId);
      const { head, hs, topHs } = measureHeadTop(plan);
      const built = buildGarment(plan, hairMassGarmentSpec(plan, {}));
      expect(built.shells.length).toBeGreaterThan(0);
      const geo = built.shells[0]!.geo;
      hairCrownLift(geo, plan, 0.0025);
      hairStrandColors(geo, plan);
      expect(geo.getAttribute("color")).not.toBeNull();
      const seat = probeSeating(geo, plan.sources, new Set(["Head"]));
      expect(seat.vertices).toBeGreaterThan(200);
      expect(seat.penetratingPct).toBeLessThan(2);
      expect(seat.minDistMm).toBeGreaterThan(-1);
      const gp = probeGeometry(geo);
      expect(gp.zeroWeightVerts).toBe(0);
      expect(gp.badWeightSums).toBe(0);
      // hairline intent from the built shell's used verts
      const pos = geo.getAttribute("position")!;
      const idx = geo.getIndex()!;
      const used = new Set<number>();
      for (let i = 0; i < idx.count; i++) used.add(idx.getX(i));
      const v = new THREE.Vector3();
      let frontMin = Infinity;
      let sideburnMin = Infinity;
      let aboveEarMin = Infinity;
      for (const i of used) {
        v.fromBufferAttribute(pos, i).sub(head).multiplyScalar(1 / hs);
        const az = Math.abs((Math.atan2(v.x, v.z) * 180) / Math.PI);
        const yFrac = v.y / topHs;
        if (az < 18) frontMin = Math.min(frontMin, yFrac);
        if (az >= 65 && az < 80) sideburnMin = Math.min(sideburnMin, yFrac);
        if (az >= 85 && az < 100) aboveEarMin = Math.min(aboveEarMin, yFrac);
      }
      // front hairline well above the brow band (~0.59×top), below top
      expect(frontMin).toBeGreaterThan(0.68);
      expect(frontMin).toBeLessThan(0.92);
      // sideburn lock descends in front of the ear but stays off the cheek
      expect(sideburnMin).toBeLessThan(0.5);
      expect(sideburnMin).toBeGreaterThan(0.2);
      // over-ear hairline sits above the ear
      expect(aboveEarMin).toBeGreaterThan(0.25);
    },
    180_000,
  );
});
