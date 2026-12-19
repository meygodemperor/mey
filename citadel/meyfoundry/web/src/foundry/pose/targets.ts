import * as THREE from "three";
import { CCDIKSolver } from "three/examples/jsm/animation/CCDIKSolver.js";
import type { MeasurementPlan } from "../measure";
import { applyFKPose, collectSkeletonBones } from "../pose";

/**
 * Target-based pose authoring (Phase D) — pure TS, real CCDIKSolver.
 *
 * Targets are PLAN-RELATIVE: `{anchor, offset}` evaluated against the
 * MeasurementPlan (`plan.pos(anchor) + offset`), so one authored pose
 * adapts to any base/proportion. Solver pipeline (on a rest-pose
 * clone):
 *   1. seed elbow/knee bends (FK micro-pose) so CCD chooses the
 *      anatomical bend plane;
 *   2. spine/head world-axis orientation deltas;
 *   3. CCDIKSolver chains (clavicle→upperarm→lowerarm→hand,
 *      thigh→calf→foot) with temporary dummy target bones (removed
 *      after solve; `skeleton.bones` restored);
 *   4. foot yaw (turned-out stance);
 *   5. palm-frame finger grips around the prop grip axis.
 * Legacy Euler poses keep the Phase B FK path untouched.
 */

export interface PoseTargetPoint {
  anchor: string;
  offset: [number, number, number];
}

export interface PoseTargets {
  rightWrist?: PoseTargetPoint;
  leftWrist?: PoseTargetPoint;
  rightAnkle?: PoseTargetPoint & { yawDeg?: number };
  leftAnkle?: PoseTargetPoint & { yawDeg?: number };
  head?: { yawDeg?: number; pitchDeg?: number };
  spine?: { pitchDeg?: number; twistDeg?: number };
}

export interface PoseGripSpec {
  type: "wrap";
  radius?: number;
  /** finger-wrap amount 0..1 (default 1 = full fist wrap);
   * <1 = relaxed curl for empty hands (round-3) */
  curl?: number;
  /** Desired blade/grip axis in world space (e.g. [1,0,0] horizontal
   * screen-right). When set, the solver compensates the mount from
   * the posed hand frame so the axis lands exact on any base; the
   * solved mount euler is returned for the prop render mount. */
  bladeDirWorld?: [number, number, number];
}

export interface PoseGrips {
  right?: PoseGripSpec;
  left?: PoseGripSpec;
}

export interface PropMountInfo {
  /** prop mount Euler degrees (piece params mountRx/Ry/Rz) */
  eulerDeg: [number, number, number];
}

export interface GripSolveInfo {
  /** grip/blade axis in world space (prop +Y through the hand frame) */
  axisWorld: THREE.Vector3;
  centreWorld: THREE.Vector3;
  /** mount euler (deg XYZ) the component must use for this prop */
  mountEulerDeg: [number, number, number];
  /** fingertip bone world positions by finger name */
  fingertips: Record<string, THREE.Vector3>;
}

export interface TargetSolveResult {
  restPos: Map<string, THREE.Vector3>;
  /** angular residuals in degrees (achieved vs target direction) */
  residuals: {
    rightWristDeg?: number;
    leftWristDeg?: number;
    rightAnkleDeg?: number;
    leftAnkleDeg?: number;
  };
  grips: { right?: GripSolveInfo; left?: GripSolveInfo };
}

const DEG = Math.PI / 180;

function boneByName(skeleton: THREE.Skeleton, name: string): THREE.Bone {
  const bone = skeleton.getBoneByName(name);
  if (!bone) throw new Error(`bone ${name} not found`);
  return bone;
}

/** Rotate `bone` about a world axis through its own origin. */
export function rotateBoneWorld(
  bone: THREE.Bone,
  axisWorld: THREE.Vector3,
  angleRad: number,
): void {
  if (Math.abs(angleRad) < 1e-9) return;
  const parentWorldQ = bone.parent
    ? bone.parent.getWorldQuaternion(new THREE.Quaternion())
    : new THREE.Quaternion();
  const worldQ = bone.getWorldQuaternion(new THREE.Quaternion());
  const delta = new THREE.Quaternion().setFromAxisAngle(axisWorld, angleRad);
  const desired = delta.multiply(worldQ);
  bone.quaternion
    .copy(parentWorldQ.invert().multiply(desired))
    .normalize();
  bone.updateMatrixWorld(true);
}

function evaluateTarget(plan: MeasurementPlan, t: PoseTargetPoint): THREE.Vector3 | null {
  const anchor = plan.pos(t.anchor);
  if (!anchor) return null;
  return anchor.clone().add(new THREE.Vector3(t.offset[0], t.offset[1], t.offset[2]));
}

function angleResidualDeg(
  rootPos: THREE.Vector3,
  achieved: THREE.Vector3,
  target: THREE.Vector3,
): number {
  const a = achieved.clone().sub(rootPos).normalize();
  const b = target.clone().sub(rootPos).normalize();
  return THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1)));
}

interface ChainSpec {
  key: "rightWrist" | "leftWrist" | "rightAnkle" | "leftAnkle";
  effector: string;
  rootBone: string;
  links: string[];
  target: THREE.Vector3;
}

export function solveTargetsPose(
  root: THREE.Object3D,
  mesh: THREE.SkinnedMesh,
  skeleton: THREE.Skeleton,
  plan: MeasurementPlan,
  targets: PoseTargets,
  grips: PoseGrips | undefined,
  mounts: { right?: PropMountInfo; left?: PropMountInfo },
): TargetSolveResult {
  const allBones = collectSkeletonBones(root);
  // 1) seed bends (also captures rest positions for residuals/debug).
  // Arm seeds bring CCDIK's local optimum to the anatomical bend
  // plane instead of elbow-out — BUT the legacy seed raises the
  // right arm (hero-raise geometry), so hanging-arm targets against
  // it resolve elbow-flared (round-2 loop2: right arm akimbo while
  // the left hung straight). Adaptive seeding: a wrist target BELOW
  // its shoulder seeds that arm hanging (upperarm rotated down from
  // T-pose: _r Z+, _l Z−), slight forward elbow bend; raised targets
  // keep the legacy hero-raise seeds byte-identical.
  const seedPose: Record<string, [number, number, number]> = {
    upperarm_r: [0, 0, -70],
    lowerarm_r: [24, 8, -2],
    upperarm_l: [8, 0, -32],
    lowerarm_l: [22, -6, -6],
    calf_l: [10, 0, 0],
    calf_r: [10, 0, 0],
  };
  const seedHanging = (
    wrist: PoseTargetPoint | undefined,
    shoulderBone: string,
    upper: string,
    lower: string,
    downZ: number,
  ) => {
    if (!wrist) return;
    const shoulder = plan.pos(shoulderBone);
    const tgt = evaluateTarget(plan, wrist);
    if (!shoulder || !tgt) return;
    if (tgt.y < shoulder.y - 0.05) {
      seedPose[upper] = [6, 0, downZ];
      seedPose[lower] = [20, 0, downZ > 0 ? 4 : -4];
    }
  };
  seedHanging(targets.rightWrist, "upperarm_r", "upperarm_r", "lowerarm_r", 72);
  seedHanging(targets.leftWrist, "upperarm_l", "upperarm_l", "lowerarm_l", -72);
  const { restPos } = applyFKPose(allBones, seedPose);
  root.updateMatrixWorld(true);

  // 2) spine/head orientation (world-axis deltas at bone origins)
  const X = new THREE.Vector3(1, 0, 0);
  const Y = new THREE.Vector3(0, 1, 0);
  if (targets.spine) {
    const spine02 = boneByName(skeleton, "spine_02");
    if (targets.spine.twistDeg) rotateBoneWorld(spine02, Y, targets.spine.twistDeg * DEG);
    if (targets.spine.pitchDeg) rotateBoneWorld(spine02, X, targets.spine.pitchDeg * DEG);
  }
  if (targets.head) {
    const neck = boneByName(skeleton, "neck_01");
    const head = boneByName(skeleton, "Head");
    if (targets.head.pitchDeg) {
      rotateBoneWorld(neck, X, (targets.head.pitchDeg * 0.6) * DEG);
      rotateBoneWorld(head, X, (targets.head.pitchDeg * 0.4) * DEG);
    }
    if (targets.head.yawDeg) rotateBoneWorld(head, Y, targets.head.yawDeg * DEG);
  }
  root.updateMatrixWorld(true);

  // 3) CCDIK chains with dummy target bones
  const chainSpecs: ChainSpec[] = [];
  const addChain = (
    key: ChainSpec["key"],
    effector: string,
    rootBone: string,
    links: string[],
    t: PoseTargetPoint | undefined,
  ) => {
    if (!t) return;
    const target = evaluateTarget(plan, t);
    if (target) chainSpecs.push({ key, effector, rootBone, links, target });
  };
  addChain("rightWrist", "hand_r", "upperarm_r", ["lowerarm_r", "upperarm_r", "clavicle_r"], targets.rightWrist);
  addChain("leftWrist", "hand_l", "upperarm_l", ["lowerarm_l", "upperarm_l", "clavicle_l"], targets.leftWrist);
  addChain("rightAnkle", "foot_r", "thigh_r", ["calf_r", "thigh_r"], targets.rightAnkle);
  addChain("leftAnkle", "foot_l", "thigh_l", ["calf_l", "thigh_l"], targets.leftAnkle);

  const dummies: THREE.Bone[] = [];
  const iks: ConstructorParameters<typeof CCDIKSolver>[1] = [];
  const boneIndex = (name: string) => {
    const i = skeleton.bones.findIndex((b) => b.name === name);
    if (i < 0) throw new Error(`bone ${name} not in skeleton`);
    return i;
  };
  for (const chain of chainSpecs) {
    const dummy = new THREE.Bone();
    dummy.name = `__ik_target_${chain.key}`;
    dummy.position.copy(chain.target);
    root.add(dummy);
    dummy.updateMatrixWorld(true);
    const targetIndex = skeleton.bones.length;
    skeleton.bones.push(dummy);
    dummies.push(dummy);
    iks.push({
      target: targetIndex,
      effector: boneIndex(chain.effector),
      links: chain.links.map((name) => ({ index: boneIndex(name) })),
      iteration: 24,
    } as never);
  }
  try {
    if (iks.length) {
      const solver = new CCDIKSolver(mesh, iks);
      solver.update();
    }
  } finally {
    for (const dummy of dummies) {
      const i = skeleton.bones.indexOf(dummy);
      if (i >= 0) skeleton.bones.splice(i, 1);
      root.remove(dummy);
    }
  }
  root.updateMatrixWorld(true);

  // 4) foot yaw (turned-out stance)
  const yawFoot = (name: string, yawDeg: number | undefined) => {
    if (!yawDeg) return;
    rotateBoneWorld(boneByName(skeleton, name), Y, yawDeg * DEG);
  };
  yawFoot("foot_r", targets.rightAnkle?.yawDeg);
  yawFoot("foot_l", targets.leftAnkle?.yawDeg);
  root.updateMatrixWorld(true);

  // residuals vs authored targets (angular, from chain root)
  const residuals: TargetSolveResult["residuals"] = {};
  for (const chain of chainSpecs) {
    const achieved = boneByName(skeleton, chain.effector).getWorldPosition(new THREE.Vector3());
    const rootPos = boneByName(skeleton, chain.rootBone).getWorldPosition(new THREE.Vector3());
    const deg = angleResidualDeg(rootPos, achieved, chain.target);
    if (chain.key === "rightWrist") residuals.rightWristDeg = deg;
    if (chain.key === "leftWrist") residuals.leftWristDeg = deg;
    if (chain.key === "rightAnkle") residuals.rightAnkleDeg = deg;
    if (chain.key === "leftAnkle") residuals.leftAnkleDeg = deg;
  }

  // 5) grips (palm-frame finger wrap)
  const gripInfos = solveGrips(root, skeleton, plan, grips, mounts);
  root.updateMatrixWorld(true);

  return { restPos, residuals, grips: gripInfos };
}

/**
 * Palm-frame finger wrap: each finger segment rotates about the
 * axis perpendicular to (segment direction × direction to grip
 * centre), by an arc-length-scaled angle — proximal to distal, so
 * fingertips curl around the prop grip axis. Returns grip frames
 * for verification (blade axis + fingertip positions).
 */
export function solveGrips(
  root: THREE.Object3D,
  skeleton: THREE.Skeleton,
  plan: MeasurementPlan,
  grips: PoseGrips | undefined,
  mounts: { right?: PropMountInfo; left?: PropMountInfo },
): { right?: GripSolveInfo; left?: GripSolveInfo } {
  const out: { right?: GripSolveInfo; left?: GripSolveInfo } = {};
  if (!grips) return out;
  const sides = [
    { key: "right" as const, suffix: "r", hand: "hand_r", fore: "lowerarm_r", mount: mounts.right },
    { key: "left" as const, suffix: "l", hand: "hand_l", fore: "lowerarm_l", mount: mounts.left },
  ];
  for (const side of sides) {
    const grip = grips[side.key];
    if (!grip || grip.type !== "wrap") continue;
    const radius = grip.radius ?? 0.017;
    const curl = Math.min(1, Math.max(0, grip.curl ?? 1));
    const handBone = boneByName(skeleton, side.hand);
    const handWorldQ = handBone.getWorldQuaternion(new THREE.Quaternion());
    let mountQ = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        ((side.mount?.eulerDeg[0] ?? 0) * Math.PI) / 180,
        ((side.mount?.eulerDeg[1] ?? 0) * Math.PI) / 180,
        ((side.mount?.eulerDeg[2] ?? 0) * Math.PI) / 180,
      ),
    );
    // BoneMount render composition: holder = inv(restHand) * T * mountQ,
    // so the rendered prop axis is handQ * inv(restQ) * mountQ * Y.
    // Compensation must therefore solve mountQ = restQ * inv(handQ) * desiredQ.
    const restHandQ = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().extractRotation(planRestMatrix(plan, side.hand)),
    );
    if (grip.bladeDirWorld) {
      const axisW = new THREE.Vector3(...grip.bladeDirWorld).normalize();
      const zApprox = new THREE.Vector3(0, 0, 1);
      const zAxis = zApprox.addScaledVector(axisW, -zApprox.dot(axisW)).normalize();
      const xAxis = new THREE.Vector3().crossVectors(axisW, zAxis).normalize();
      const basis = new THREE.Matrix4().makeBasis(xAxis, axisW, zAxis);
      const desiredQ = new THREE.Quaternion().setFromRotationMatrix(basis);
      mountQ = restHandQ
        .clone()
        .multiply(handWorldQ.clone().invert())
        .multiply(desiredQ);
    }
    const mountEuler = new THREE.Euler().setFromQuaternion(mountQ, "XYZ");
    const mountEulerDeg: [number, number, number] = [
      THREE.MathUtils.radToDeg(mountEuler.x),
      THREE.MathUtils.radToDeg(mountEuler.y),
      THREE.MathUtils.radToDeg(mountEuler.z),
    ];
    // Render-truth axis (BoneMount composition), used for wrap + reporting
    const axisWorld = new THREE.Vector3(0, 1, 0)
      .applyQuaternion(mountQ)
      .applyQuaternion(restHandQ.clone().invert())
      .applyQuaternion(handWorldQ)
      .normalize();
    // grip centre: rest grip point (hand + forearm dir * 0.114)
    // carried into posed space by the hand's world delta
    const handRest = plan.pos(side.hand);
    const foreRest = plan.pos(side.fore);
    const handPos = handBone.getWorldPosition(new THREE.Vector3());
    let centreWorld = handPos.clone();
    if (handRest && foreRest) {
      const dirRest = handRest.clone().sub(foreRest).normalize();
      const gripRest = handRest.clone().add(dirRest.clone().multiplyScalar(0.114));
      const deltaQ = handWorldQ.clone().multiply(restHandQ.clone().invert());
      centreWorld = gripRest.sub(handRest).applyQuaternion(deltaQ).add(handPos);
    }
    const fingertips: Record<string, THREE.Vector3> = {};
    const wrapFinger = (finger: string, anglesDeg: number[]) => {
      for (let seg = 1; seg <= 3; seg++) {
        const boneName = `${finger}_0${seg}_${side.suffix}`;
        let bone: THREE.Bone;
        try {
          bone = boneByName(skeleton, boneName);
        } catch {
          return;
        }
        const child = bone.children.find((c) => (c as THREE.Bone).isBone) as THREE.Bone | undefined;
        const from = bone.getWorldPosition(new THREE.Vector3());
        const to = child
          ? child.getWorldPosition(new THREE.Vector3())
          : from.clone().add(new THREE.Vector3(0, 0.02, 0));
        const dir = to.sub(from);
        if (dir.lengthSq() < 1e-10) continue;
        dir.normalize();
        const toCentre = centreWorld.clone().sub(from).normalize();
        const axis = new THREE.Vector3().crossVectors(dir, toCentre);
        if (axis.lengthSq() < 1e-10) continue;
        axis.normalize();
        const segLen = from.distanceTo(to);
        const arc = THREE.MathUtils.clamp(segLen / 0.03, 0.75, 1.15);
        rotateBoneWorld(bone, axis, anglesDeg[seg - 1] * DEG * arc);
        root.updateMatrixWorld(true);
        if (seg === 3) fingertips[finger] = bone.getWorldPosition(new THREE.Vector3());
      }
    };
    for (const finger of ["index", "middle", "ring", "pinky"]) {
      wrapFinger(finger, [72 * curl, 62 * curl, 42 * curl]);
    }
    wrapFinger("thumb", [52 * curl, 40 * curl, 26 * curl]);
    root.updateMatrixWorld(true);
    out[side.key] = { axisWorld, centreWorld, mountEulerDeg, fingertips };
  }
  return out;
}

/** Rest world matrix for a bone from the plan rest inverses is not
 * stored on the plan; recover orientation via the skeleton's
 * boneInverses (inverse of rest world). Returns inv(restWorldQuat)
 * composed as a rotation matrix whose quaternion extraction yields
 * restWorldQ. Implemented via skeleton boneInverses directly. */
function planRestMatrix(plan: MeasurementPlan, boneName: string): THREE.Matrix4 {
  const skeleton = plan.skeleton;
  const idx = skeleton ? plan.bodyBoneIndex(boneName) : -1;
  const inv = skeleton && idx >= 0 ? skeleton.boneInverses[idx] : undefined;
  if (!inv) return new THREE.Matrix4();
  return inv.clone().invert();
}

/** Angular error (deg) between a grip/blade axis and a desired world direction. */
export function axisAngleDeg(axis: THREE.Vector3, desired: THREE.Vector3): number {
  return THREE.MathUtils.radToDeg(
    Math.acos(THREE.MathUtils.clamp(axis.clone().normalize().dot(desired.clone().normalize()), -1, 1)),
  );
}

/** Distance from a point to the grip axis line (through centre along axis). */
export function distanceToAxis(
  point: THREE.Vector3,
  centre: THREE.Vector3,
  axis: THREE.Vector3,
): number {
  const rel = point.clone().sub(centre);
  const along = rel.dot(axis);
  return rel.clone().addScaledVector(axis, -along).length();
}

/** Hero-raise pose as targets+grips (Phase E panel chip + tests).
 * Mirrors the migrated god-emperor state pose exactly. */
export const HERO_RAISE_TARGETS: PoseTargets = {
  rightWrist: { anchor: "Head", offset: [-0.26, 0.35, 0.06] },
  leftWrist: { anchor: "pelvis", offset: [0.36, 0.1, 0.18] },
  rightAnkle: { anchor: "pelvis", offset: [-0.44, -0.86, 0.02], yawDeg: -16 },
  leftAnkle: { anchor: "pelvis", offset: [0.44, -0.86, -0.02], yawDeg: 16 },
  spine: { pitchDeg: 2, twistDeg: -6 },
  head: { pitchDeg: 1, yawDeg: 5 },
};

export const HERO_RAISE_GRIPS: PoseGrips = {
  right: { type: "wrap", radius: 0.017, bladeDirWorld: [1, 0, 0] },
  left: { type: "wrap", radius: 0.017, bladeDirWorld: [0.72, 0.58, 0.38] },
};
