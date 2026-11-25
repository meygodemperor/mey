import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  buildSigilShapes,
  COIN_BEVEL_S,
  COIN_BEVEL_T,
  COIN_DEPTH,
  EYE_DEPTH,
  EYE_PROTRUDE,
} from "@/components/three/sigil-shapes";

describe("sigil geometry bounds", () => {
  const set = buildSigilShapes(4);

  it("normalizes the longest span to 4 and stays consistent with SIGIL_BOUNDS", () => {
    expect(set.width).toBeCloseTo(3.387169, 4);
    expect(set.height).toBeCloseTo(4, 5);
    expect(set.width / set.height).toBeCloseTo(0.846792, 4);
  });

  it("produces two star pieces that tile the hexagram with the eye cut out", () => {
    expect(set.star.length).toBe(2);
    for (const shape of set.star) {
      expect(shape.holes.length).toBe(0);
      expect(shape.getPoints(4).length).toBeGreaterThan(0);
    }
  });

  it("gives the eye ring exactly one hole (the pupil)", () => {
    expect(set.eye.holes.length).toBe(1);
  });
});

describe("sigil extrusion depths (eye protrusion contract)", () => {
  const set = buildSigilShapes(4);

  const coinOpts = {
    depth: COIN_DEPTH,
    bevelEnabled: true,
    bevelThickness: COIN_BEVEL_T,
    bevelSize: COIN_BEVEL_S,
    bevelSegments: 2,
    steps: 1,
  };
  const raisedOpts = { depth: EYE_DEPTH, bevelEnabled: false, steps: 1 };

  function zRange(shape: THREE.Shape, opts: Record<string, unknown>): [number, number] {
    const geo = new THREE.ExtrudeGeometry(shape, opts).translate(
      0,
      0,
      -(opts.depth as number) / 2
    );
    geo.computeBoundingBox();
    return [geo.boundingBox!.min.z, geo.boundingBox!.max.z];
  }

  it("eye ring protrudes 50% of the layer height beyond both star faces", () => {
    const [starMin, starMax] = zRange(set.star[0], coinOpts);
    const [eyeMin, eyeMax] = zRange(set.eye, raisedOpts);
    const starFacePos = COIN_DEPTH / 2; // flat face before bevel
    const starFaceNeg = -COIN_DEPTH / 2;
    expect(eyeMax - starFacePos).toBeCloseTo(EYE_PROTRUDE, 4);
    expect(starFaceNeg - eyeMin).toBeCloseTo(EYE_PROTRUDE, 4);
    // bevel pokes the star slightly past its flat face, never beyond the eye
    expect(starMax).toBeLessThan(eyeMax);
    expect(starMin).toBeGreaterThan(eyeMin);
  });

  it("keeps the pupil at the old coin height (flush with star faces)", () => {
    const [pupilMin, pupilMax] = zRange(set.pupil, coinOpts);
    const [starMin, starMax] = zRange(set.star[0], coinOpts);
    expect(pupilMax).toBeCloseTo(starMax, 4);
    expect(pupilMin).toBeCloseTo(starMin, 4);
  });

  it("eye depth equals coin depth plus twice the protrusion", () => {
    expect(EYE_DEPTH).toBeCloseTo(COIN_DEPTH + EYE_PROTRUDE * 2, 6);
  });
});
