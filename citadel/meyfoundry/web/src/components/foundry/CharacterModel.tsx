"use client";

import { useGLTF } from "@react-three/drei/core/Gltf";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  BASES,
  type CharacterState,
  type Colorway,
} from "@/lib/character-types";
import { pieceById, type PieceDef } from "@/lib/pieces";
import { resolvePose } from "@/lib/poses";
import { EMBLEMS, type MeyEmblemSpec } from "@meymatrix/ui/emblems";
import {
  buildMeasurementPlan,
  emptyMeasurementPlan,
  findSkeleton,
  type MeasurementPlan,
  type RestInverses,
} from "@/foundry/measure";
import {
  azimuthPanelColors,
  bindToBodySkeleton,
  buildGarment,
  closestPointOnSurface,
  loftBandGeometry,
  panelVertexColors,
  profileSweep,
  seamCurveGeometry,
  seamRibbonGeometry,
  bootGarmentSpec,
  necklineCover,
  shellSourcesFrom,
  tintNamedMesh,
  trunksGarmentSpec,
  hairMassGarmentSpec,
  hairCrownLift,
  hairStrandColors,
  smoothPositions,
  type HairMassParams,
} from "@/foundry/garment";
import { smoothEmblemPath } from "@/foundry/emblem-path";
import { drapeCapeGeometry, type CapeParams } from "@/foundry/cloth";
import {
  buckleRectGeometry,
  claspCentreGeometry,
  claspPadGeometry,
  decalPlaneGeo,
  discGeo,
  earFinGeometry,
  finBladeGeometry,
  medallionGeometry,
  pouchFlapGeometry,
  pouchGeometry,
  voxelSkinGeometry,
} from "@/foundry/sculpt";
import {
  energyCoreGeometry,
  energyGlowGeometry,
  energyMidGeometry,
  energyTipGeometry,
  guardGeometry,
  hiltGeometry,
  stageDiscGeometry,
  swordBladeGeometry,
  swordEdgeGeometry,
  swordTipGeometry,
} from "@/foundry/props";
import { applyFKPose, collectSkeletonBones } from "@/foundry/pose";
import {
  solveTargetsPose,
  type TargetSolveResult,
} from "@/foundry/pose/targets";
import { entryPalette } from "@/foundry/validate";
import { ensureContrast } from "@/foundry/recipes";
import {
  chestRefUp,
  computeSeatingFrame,
  foreheadRefUp,
  type SeatingFrame,
} from "@/foundry/seating";
import { projectSkinnedDecal, sizedFrame } from "@/foundry/decal";
import { probeDecal, probeSeating } from "@/foundry/probe";
import {
  materialPreset,
  presetNormalData,
  trimStripData,
  type MaterialPresetId,
  type PixelData,
} from "@/foundry/materials";

export { restBonePos } from "@/foundry/measure";

/** Cape UV detail canvas (Phase C.6 UV channel): near-white cloth
 * with a hem band + weave speckle (seeded LCG, deterministic).
 * Multiplies the cape colour; vertex colours keep fold shading. */
export function makeCapeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);
  // hem band (canvas bottom = cape hem at v=0)
  const grad = ctx.createLinearGradient(0, 196, 0, 256);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 196, 256, 60);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.fillRect(0, 248, 256, 3);
  // weave stripes
  ctx.fillStyle = "rgba(0,0,0,0.045)";
  for (let x = 0; x < 256; x += 8) ctx.fillRect(x, 0, 2, 256);
  for (let y = 0; y < 256; y += 8) ctx.fillRect(0, y, 256, 1);
  // seeded speckle
  let seed = 66;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  ctx.fillStyle = "rgba(0,0,0,0.05)";
  for (let i = 0; i < 500; i++) {
    ctx.fillRect(Math.floor(rnd() * 256), Math.floor(rnd() * 256), 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** DataTexture from pure-TS pixel data (materials.ts): colour maps
 * are sRGB, normal maps stay NoColorSpace (data), both repeat-wrapped
 * and max-anisotropy (nextgen-2 T1.4/T5.2). */
export function dataTextureFromPixels(
  px: PixelData,
  opts: { srgb?: boolean; anisotropy?: number; repeat?: number } = {},
): THREE.DataTexture {
  const tex = new THREE.DataTexture(px.data, px.width, px.height, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (opts.repeat) tex.repeat.set(opts.repeat, opts.repeat);
  tex.colorSpace = opts.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = opts.anisotropy ?? 8;
  tex.needsUpdate = true;
  return tex;
}

/** 4-step toon ramp shared by every worn piece. */
export function makeGradientMap(): THREE.DataTexture {
  const data = new Uint8Array([90, 150, 210, 255]);
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function toonSwap(
  root: THREE.Object3D,
  gradientMap: THREE.DataTexture,
  tintHex?: string,
) {
  const tint = tintHex ? new THREE.Color(tintHex) : null;
  root.traverse((obj: THREE.Object3D) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      const swap = (mat: THREE.Material): THREE.Material => {
        const std = mat as THREE.MeshStandardMaterial;
        const color = std.color ? std.color.clone() : new THREE.Color("#ffffff");
        if (tint) color.multiply(tint);
        return new THREE.MeshToonMaterial({
          map: std.map ?? null,
          color,
          gradientMap,
        });
      };
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(swap)
        : swap(mesh.material);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    }
  });
}

/**
 * BoneMount — attaches children to a rig bone at a desired REST-world
 * transform (local matrix precomputed from the rest inverse), so
 * procedural pieces follow pose bone rotations.
 */
function BoneMount({
  skeleton,
  restInv,
  boneName,
  px,
  py,
  pz,
  rx = 0,
  ry = 0,
  rz = 0,
  /** nextgen-2 T1.1: explicit world quaternion (seating frames);
   * when present it replaces the rx/ry/rz degrees API for this mount */
  quaternion,
  scale = 1,
  children,
}: {
  skeleton: THREE.Skeleton;
  restInv: RestInverses;
  boneName: string;
  px: number;
  py: number;
  pz: number;
  rx?: number;
  ry?: number;
  rz?: number;
  quaternion?: THREE.Quaternion;
  /** uniform scale about the mount origin (default 1) */
  scale?: number;
  children: ReactNode;
}) {
  const holder = useMemo(() => {
    const bone = skeleton.getBoneByName(boneName);
    const inv = restInv.get(boneName);
    if (!bone || !inv) return null;
    const rad = (d: number) => (d * Math.PI) / 180;
    const world = new THREE.Matrix4().compose(
      new THREE.Vector3(px, py, pz),
      quaternion ??
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler(rad(rx), rad(ry), rad(rz)),
        ),
      new THREE.Vector3(scale, scale, scale),
    );
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    g.matrix.copy(inv.clone().multiply(world));
    return { bone, g };
  }, [skeleton, restInv, boneName, px, py, pz, rx, ry, rz, scale, quaternion]);

  useEffect(() => {
    if (!holder) return;
    holder.bone.add(holder.g);
    return () => {
      holder.bone.remove(holder.g);
    };
  }, [holder]);

  if (!holder) return null;
  return <primitive object={holder.g}>{children}</primitive>;
}

function GlbPiece({
  url,
  skeleton,
  tint,
  gradientMap,
  fitScale = 1,
  fitCentre,
}: {
  url: string;
  skeleton: THREE.Skeleton;
  tint: string;
  gradientMap: THREE.DataTexture;
  /** Bake a uniform fit into cloned bind-space geometry about
   * `fitCentre` (headScale fit for asset hair). Skinned meshes must
   * NOT be BoneMount-wrapped for this — the mount would double-apply
   * the bone pose and sink the part into the body. */
  fitScale?: number;
  fitCentre?: THREE.Vector3;
}) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const cloned = skeletonClone(scene);
    if (fitScale !== 1 && fitCentre) {
      cloned.traverse((obj: THREE.Object3D) => {
        const mesh = obj as THREE.SkinnedMesh;
        if (mesh.isSkinnedMesh) {
          const geo = mesh.geometry.clone();
          geo.translate(-fitCentre.x, -fitCentre.y, -fitCentre.z);
          geo.scale(fitScale, fitScale, fitScale);
          geo.translate(fitCentre.x, fitCentre.y, fitCentre.z);
          mesh.geometry = geo;
        }
      });
    }
    bindToBodySkeleton(cloned, skeleton);
    toonSwap(cloned, gradientMap, tint);
    return cloned;
  }, [scene, skeleton, tint, gradientMap, fitScale, fitCentre]);
  return <primitive object={model} />;
}

/* ---- procedural pieces (bone-attached; geometry authored in holder
 * local space, which equals world axes at rest) ---- */

interface MountCommon {
  skeleton: THREE.Skeleton;
  restInv: RestInverses;
  plan: MeasurementPlan;
  /** Phase D: solver-compensated prop mounts (deg XYZ) per hand,
   * present only for target-based poses */
  gripMounts?: {
    right?: [number, number, number];
    left?: [number, number, number];
  };
}

function ProceduralCape({
  colors,
  def,
  baseScene,
  gradientMap,
  skeleton,
  restInv,
  plan,
}: {
  colors: Colorway;
  def: PieceDef;
  baseScene: THREE.Object3D;
  gradientMap: THREE.DataTexture;
} & MountCommon) {
  const capeParams: CapeParams = useMemo(
    () => ({
      length: Number(def.params?.length ?? 1.05),
      topWidth: Number(def.params?.topWidth ?? 0.42),
      bottomWidth: Number(def.params?.bottomWidth ?? 0.62),
      scallops: Number(def.params?.scallops ?? 0),
      foldDepth: Number(def.params?.foldDepth ?? 0),
      flarePow: Number(def.params?.flarePow ?? 1),
      scallopDepth: Number(def.params?.scallopDepth ?? 0.095),
      backCurve: Number(def.params?.backCurve ?? 0.32),
      billow: Number(def.params?.billow ?? 2.4),
      shoulderDroop: Number(def.params?.shoulderDroop ?? 0),
      cornerDrop: Number(def.params?.cornerDrop ?? 0.13),
      topCurve: Number(def.params?.topCurve ?? 0),
      shoulderWrap: Number(def.params?.shoulderWrap ?? 0.16),
      seatTop: Number(def.params?.seatTop ?? 0),
      seatLift:
        def.params?.seatLift !== undefined ? Number(def.params.seatLift) : undefined,
    }),
    [def.params],
  );
  const clasps = Number(def.params?.clasps ?? 0) === 1;
  // Phase C.5: offline drape bake (deterministic) replaces the
  // authored sheet; mount point measured from the plan. mountY /
  // mountZ params offset the shoulder mount (default legacy 0).
  const mountPoint = useMemo(() => {
    const spine03 = plan.pos("spine_03") ?? new THREE.Vector3(0, 1.311, 0.007);
    const mY = Number(def.params?.mountY ?? 0);
    const mZ = Number(def.params?.mountZ ?? 0);
    return spine03.clone().add(new THREE.Vector3(0, 0.159 + mY, -0.182 + mZ));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, def.params?.mountY, def.params?.mountZ]);
  const geo = useMemo(
    () => drapeCapeGeometry(capeParams, plan, mountPoint),
    [capeParams, plan, mountPoint],
  );
  const capeTex = useMemo(makeCapeTexture, []);
  // Mount + clasp anchors measured from the rest skeleton: cape origin
  // rides spine_03; clasps are lathe-sculpted discs SEATED on the
  // measured shoulder surface point (R2 — no floating cylinders).
  const anchors = useMemo(() => {
    const mount = mountPoint;
    const seated = (bone: string, clav: string) => {
      const shoulder = plan.pos(bone);
      if (!shoulder) return null;
      const dir = new THREE.Vector3(-Math.sign(shoulder.x) * 0.2, 0.8, 0.45).normalize();
      // BVH closest surface point (Phase C), lifted along its normal
      const hit = closestPointOnSurface(
        plan.sources,
        new Set([bone, clav]),
        shoulder.clone().add(dir.clone().multiplyScalar(0.3)),
      );
      const surf = hit
        ? hit.point.clone().addScaledVector(hit.normal, 0.002)
        : shoulder.clone().add(dir.clone().multiplyScalar(0.07));
      const world = surf;
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const e = new THREE.Euler().setFromQuaternion(q, "XYZ");
      const deg = (r: number) => (r * 180) / Math.PI;
      return {
        pos: world.sub(mount.clone()),
        euler: [deg(e.x), deg(e.y), deg(e.z)] as [number, number, number],
      };
    };
    return {
      mount,
      claspR: seated("upperarm_r", "clavicle_r"),
      claspL: seated("upperarm_l", "clavicle_l"),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restInv, baseScene, skeleton]);
  const claspGroups = [
    { key: "r", v: anchors.claspR },
    { key: "l", v: anchors.claspL },
  ].filter((c) => c.v);
  // Phase C.4: SDF-sculpted clasps (isosurface + sculptToSDF)
  const claspPadGeo = useMemo(() => claspPadGeometry(), []);
  const claspCentreGeo = useMemo(() => claspCentreGeometry(), []);
  return (
    <BoneMount skeleton={skeleton} restInv={restInv} boneName="spine_03" px={anchors.mount.x} py={anchors.mount.y} pz={anchors.mount.z}>
      <mesh geometry={geo}>
        <meshToonMaterial
          color={colors.primary}
          gradientMap={gradientMap}
          side={THREE.DoubleSide}
          vertexColors
          map={capeTex}
        />
      </mesh>
      {clasps
        ? claspGroups.map(({ key, v }) => (
            <group key={key} position={[v!.pos.x, v!.pos.y, v!.pos.z]} rotation={v!.euler}>
              {/* lathe-sculpted red pad + black centre, seated on shoulder */}
              <mesh geometry={claspPadGeo}>
                <meshToonMaterial color={colors.primary} gradientMap={gradientMap} />
              </mesh>
              <mesh geometry={claspCentreGeo} position={[0, 0.016, 0]}>
                <meshToonMaterial color={colors.secondary} gradientMap={gradientMap} />
              </mesh>
            </group>
          ))
        : null}
    </BoneMount>
  );
}

function ProceduralBelt({
  colors,
  def,
  baseScene,
  gradientMap,
  skeleton,
  restInv,
  plan,
}: {
  colors: Colorway;
  def: PieceDef;
  baseScene: THREE.Object3D;
  gradientMap: THREE.DataTexture;
} & MountCommon) {
  const band = Number(def.params?.band ?? 0.07);
  const hex = def.params?.buckle === "hex";
  const oval = def.params?.buckle === "oval";
  const sigil = def.params?.buckle === "sigil" ? String(def.params?.sigil ?? "sun") : null;
  const pouches = Number(def.params?.pouches ?? 0) === 1;
  const flapColor = String(def.params?.flapColor ?? "#33363d");
  const pouchScale = Number(def.params?.pouchScale ?? 1);
  const pouchSpread = Number(def.params?.pouchSpread ?? 0.2);
  // bandMode "loft": parametric azimuth-loft band (garment.ts) —
  // grid edges are ours, so hip-crease body triangles cannot spike
  // the band edge (round-2 loops 5–9). Default "shell" = legacy.
  const loftBand = String(def.params?.bandMode ?? "shell") === "loft";
  // Phase C garment engine: belt band = rimmed cover shell on layer
  // rung 2 (effective offset 0.012, same as R2) with azimuth panel
  // vertex colours; pouches are SDF solids voxel-skinned in bind
  // space at their BVH-seated surface points; buckle is SDF-sculpted.
  const parts = useMemo(() => {
    const pelvis = plan.pos("pelvis") ?? new THREE.Vector3(0, 0.949, -0.043);
    const mount = pelvis.clone().add(new THREE.Vector3(0, 0.041, 0.043));
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const y0 = pelvis.y + 0.045 - band / 2;
    const y1 = pelvis.y + 0.045 + band / 2;
    const garment = loftBand
      ? null
      : buildGarment(plan, {
      mask: (p, dom) => {
        // hip-front verts are dominant-thigh — include them or the
        // band gets holes at the front hips (R2 close-up evidence),
        // but only high front-thigh verts: low crease verts spawn
        // long spike triangles below the band edge (loop5-7 evidence)
        if (dom === "thigh_r" || dom === "thigh_l") {
          if (p.y < y0 - 0.004 || p.z < pelvis.z + 0.1) return 0;
        } else if (dom !== "pelvis" && dom !== "spine_01") return 0;
        return sstep(y0 - 0.02, y0 + 0.016, p.y) * sstep(y1 + 0.02, y1 - 0.016, p.y);
      },
      offset: 0.005,
      layer: 2,
      smoothing: 5,
      edgeThreshold: 0.4,
      rimWidth: 0,
    });
    const bandGroup = new THREE.Group();
    const bandMat = new THREE.MeshToonMaterial({
      color: colors.primary,
      gradientMap,
      side: THREE.DoubleSide,
      vertexColors: true,
    });
    if (garment) {
      for (const sh of [...garment.shells, ...garment.rimShells]) {
        azimuthPanelColors(sh.geo, pelvis);
        const m = new THREE.SkinnedMesh(sh.geo, bandMat);
        m.name = "belt-band-shell";
        m.bind(skeleton, sh.bindMatrix);
        bandGroup.add(m);
      }
    } else {
      // loft band: same effective offset as the legacy shell
      // (0.005 + layer 2 × 0.0035 = 0.012), identity bind matrix
      // (geometry authored in bind space, body-skeleton indices).
      const loftGeo = loftBandGeometry(plan, {
        centre: pelvis,
        yBottom: y0,
        yTop: y1,
        offset: 0.012,
        bones: new Set(["pelvis", "spine_01", "thigh_l", "thigh_r"]),
      });
      if (loftGeo) {
        azimuthPanelColors(loftGeo, pelvis);
        const m = new THREE.SkinnedMesh(loftGeo, bandMat);
        m.name = "belt-band-loft";
        m.bind(skeleton, new THREE.Matrix4());
        bandGroup.add(m);
      }
    }
    const frontHit = closestPointOnSurface(
      plan.sources,
      new Set(["pelvis", "spine_01"]),
      pelvis.clone().add(new THREE.Vector3(0, 0.045, 0.35)),
    );
    const frontSurf = frontHit
      ? frontHit.point.clone().addScaledVector(frontHit.normal, 0.014)
      : pelvis.clone().add(new THREE.Vector3(0, 0.045, 0.17));
    const pouchGroup = new THREE.Group();
    if (pouches) {
      const pouchMat = new THREE.MeshToonMaterial({ color: colors.primary, gradientMap });
      const flapMat = new THREE.MeshToonMaterial({ color: flapColor, gradientMap });
      const bonePairs: [string, string, string][] = [
        ["pelvis", "pelvis", "spine_01"],
        ["spine_01", "spine_01", "spine_02"],
        ["thigh_r", "thigh_r", "calf_r"],
        ["thigh_l", "thigh_l", "calf_l"],
      ];
      for (const side of [-1, 1] as const) {
        const hit = closestPointOnSurface(
          plan.sources,
          new Set(["pelvis", "spine_01"]),
          pelvis.clone().add(new THREE.Vector3(side * pouchSpread, 0.04, 0.16)),
        );
        const centre = hit
          ? hit.point.clone().addScaledVector(hit.normal, 0.002).add(new THREE.Vector3(0, 0.012, 0))
          : mount.clone().add(new THREE.Vector3(side * 0.155, -0.01, 0.1));
        const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -side * 0.5, 0));
        const pouchGeo = pouchGeometry(0.085 * pouchScale, 0.115 * pouchScale, 0.052 * pouchScale);
        pouchGeo.applyMatrix4(
          new THREE.Matrix4().compose(centre, quat, new THREE.Vector3(1, 1, 1)),
        );
        voxelSkinGeometry(pouchGeo, plan, bonePairs);
        const pm = new THREE.SkinnedMesh(pouchGeo, pouchMat);
        pm.name = "belt-pouch-sdf";
        pm.bind(skeleton, new THREE.Matrix4());
        pouchGroup.add(pm);
        const flapGeo = pouchFlapGeometry(0.09 * pouchScale, 0.04 * pouchScale, 0.057 * pouchScale);
        const flapM = new THREE.Matrix4()
          .compose(centre, quat, new THREE.Vector3(1, 1, 1))
          .multiply(
            new THREE.Matrix4().compose(
              new THREE.Vector3(0, 0.046 * pouchScale, 0.004),
              new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.18, 0, 0)),
              new THREE.Vector3(1, 1, 1),
            ),
          );
        flapGeo.applyMatrix4(flapM);
        voxelSkinGeometry(flapGeo, plan, bonePairs);
        const fm = new THREE.SkinnedMesh(flapGeo, flapMat);
        fm.name = "belt-pouch-flap-sdf";
        fm.bind(skeleton, new THREE.Matrix4());
        pouchGroup.add(fm);
      }
    }
    return {
      mount,
      bandGroup,
      pouchGroup,
      buckleRel: frontSurf.clone().sub(mount),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, skeleton, band, colors.primary, gradientMap, pouches, flapColor, pouchScale, pouchSpread, loftBand]);

  const medallionGeo = useMemo(() => medallionGeometry(), []);
  const hexGeo = useMemo(() => medallionGeometry(0.058, 0.028, 6), []);
  const rectGeo = useMemo(() => buckleRectGeometry(0.11, band * 1.3, 0.032), [band]);
  // Oval buckle ("oval"): elliptical medallion + optional decal
  // (buckleSigil param picks the canvas shape; default "bat";
  // "none" = plain medallion, e.g. Superman's small oval clasp).
  // buckleColor overrides the medallion tint (default secondary).
  const buckleShape = String(def.params?.buckleSigil ?? "bat");
  const buckleScale = Number(def.params?.buckleScale ?? 1);
  const buckleColor = String(def.params?.buckleColor ?? colors.secondary);
  // buckleY: vertical seat offset rel the band-centre surface point
  // (default +0.004 legacy; small oval clasps seat lower, centred
  // on the band rather than riding its top edge)
  const buckleY = Number(def.params?.buckleY ?? 0.004);
  const beltMaxAniso = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const ovalTex = useMemo(
    () =>
      oval && buckleShape !== "none"
        ? emblemTexture(
            buckleShape,
            String(def.params?.buckleInk ?? "#0b0b0d"),
            Number(def.params?.sigilSmooth ?? 0),
            beltMaxAniso,
          )
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [oval, buckleShape, def.params?.sigilSmooth],
  );
  const ovalDecalGeo = useMemo(() => decalPlaneGeo(0.115, 0.09), []);
  const ovalGeo = useMemo(() => medallionGeometry(0.052, 0.024), []);

  return (
    <>
      <primitive object={parts.bandGroup} />
      <primitive object={parts.pouchGroup} />
      <BoneMount skeleton={skeleton} restInv={restInv} boneName="pelvis" px={parts.mount.x} py={parts.mount.y} pz={parts.mount.z}>
        <group>
          {oval ? (
            <group position={[parts.buckleRel.x, parts.buckleRel.y + buckleY, parts.buckleRel.z + 0.002]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh geometry={ovalGeo} scale={[1.5 * buckleScale, buckleScale, 0.72 * buckleScale]}>
                <meshToonMaterial color={buckleColor} gradientMap={gradientMap} />
              </mesh>
              {ovalTex ? (
                <group position={[0, 0.034, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[buckleScale, buckleScale, buckleScale]}>
                  <mesh geometry={ovalDecalGeo}>
                    <meshBasicMaterial map={ovalTex} transparent toneMapped={false} />
                  </mesh>
                </group>
              ) : null}
            </group>
          ) : sigil ? (
            <group position={[parts.buckleRel.x, parts.buckleRel.y + buckleY, parts.buckleRel.z + 0.002]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh geometry={medallionGeo} scale={[buckleScale, buckleScale, buckleScale]}>
                <meshToonMaterial color={colors.primary} gradientMap={gradientMap} />
              </mesh>
              <group position={[0, 0.0335, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <SigilPlane element={sigil} surround={colors.secondary} width={0.1} />
              </group>
            </group>
          ) : hex ? (
            <mesh
              geometry={hexGeo}
              scale={[buckleScale, buckleScale, buckleScale]}
              position={[parts.buckleRel.x, parts.buckleRel.y + buckleY, parts.buckleRel.z + 0.002]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <meshToonMaterial color={colors.secondary} gradientMap={gradientMap} />
            </mesh>
          ) : (
            <mesh
              geometry={rectGeo}
              scale={[buckleScale, buckleScale, buckleScale]}
              position={[parts.buckleRel.x, parts.buckleRel.y + buckleY, parts.buckleRel.z + 0.014]}
            >
              <meshToonMaterial color={colors.secondary} gradientMap={gradientMap} />
            </mesh>
          )}
        </group>
      </BoneMount>
    </>
  );
}

const EMBLEM_PATHS: Record<string, string> = {
  // Wide bat silhouette (private local design reference): pointed
  // wingtips, twin ear points, scalloped lower wing edge. 64-box.
  bat: "M2 26.5 L9 21.5 L16 19.5 L22 17.8 L25.5 13.8 L28 16.8 L30.2 15.2 L32 16.4 L33.8 15.2 L36 16.8 L38.5 13.8 L42 17.8 L48 19.5 L55 21.5 L62 26.5 L59 32.5 L53 30 L51 37 L44.5 33.5 L42.5 41 L32 35.5 L21.5 41 L19.5 33.5 L13 37 L11 30 L5 32.5 Z",
  star: "M32 2 L40 22 L62 24 L44 38 L50 60 L32 48 L14 60 L20 38 L2 24 L24 22 Z",
  bolt: "M38 2 L14 36 L30 36 L24 62 L52 26 L34 26 Z",
  diamond: "M32 2 L58 32 L32 62 L6 32 Z",
  eye: "M2 32 Q32 4 62 32 Q32 60 2 32 Z M32 20 a12 12 0 1 0 0.001 0",
};

/**
 * Two-tone shield emblem (round-3, s-shield pipeline): pentagonal
 * shield FIELD + matching outline in `ink` (= palette primary) with
 * a wide bold letterform in `field` (= palette accent) — the
 * 2026-12-14 restart round corrected the colour roles (the
 * reference shield is a red field with a pale letter; round 3 had
 * field/letter inverted). Straight-edged pentagon (side points at
 * ~40% height, per the traced reference crop) in the same 64-box
 * canvas space as emblemTexture. Private local design reference
 * (trademarked mark — never shipped branded).
 */
function emblemShieldTexture(
  ink: string,
  field: string,
  letter = "S",
  anisotropy = 8,
): THREE.CanvasTexture {
  // nextgen-2 T1.4: supersampled 1024px raster (legacy 256) so the
  // shield survives torso close-ups; letter is drawn as a vector
  // path in the same pass (font stays the documented fallback —
  // the offline sharp bake in tooling/ is the deterministic path).
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(16, 16);
  // straight-edged pentagon: flat top, short upper-right slant to the
  // side point, long diagonals to the bottom point (reference crop)
  const shield = new Path2D("M12 8 L52 8 L59 24 L32 59 L5 24 Z");
  ctx.fillStyle = ink;
  ctx.fill(shield);
  // same-colour stroke softens the corners (round joins) — the field
  // and outline are one colour by design (red shield, pale letter)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = "round";
  ctx.stroke(shield);
  // letterform: horizontally stretched bold S (the reference S fills
  // ~80% of the shield width with flared terminals; a natural-width
  // font S only reaches ~58%)
  ctx.save();
  ctx.translate(32, 33);
  ctx.scale(1.12, 1);
  ctx.translate(-32, -33);
  ctx.fillStyle = field;
  ctx.font = "900 36px 'Arial Black', Arial, 'Liberation Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 32, 33.5);
  // fatten the letterform (reference-dim blocky S): thin same-colour
  // stroke under the fill widens stems without changing colour
  ctx.strokeStyle = field;
  ctx.lineWidth = 2.4;
  ctx.strokeText(letter, 32, 33.5);
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function emblemTexture(
  shape: string,
  fill: string,
  pathSmooth = 0,
  anisotropy = 8,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(16, 16);
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineWidth = 4;
  // pathSmooth > 0: Chaikin-smooth the polygon outline (tips cut
  // lightly, flats smoothed) + round joins. 0 = legacy path as-is.
  if (pathSmooth > 0) ctx.lineJoin = "round";
  const rawPath = EMBLEM_PATHS[shape] ?? EMBLEM_PATHS.star;
  const path = new Path2D(pathSmooth > 0 ? smoothEmblemPath(rawPath, pathSmooth) : rawPath);
  ctx.fill(path, "evenodd");
  ctx.stroke(path);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

interface SigilTexture {
  tex: THREE.CanvasTexture;
  /** canvas height / width — plane height = width * aspect */
  aspect: number;
}

/**
 * Kit sigil texture: EMBLEMS[element] surround (from @meymatrix/ui/emblems
 * — never hand-copied) + shared EYE_D + pupil, drawn in tight-viewBox
 * space. Surround = `surroundColor`, eye = white, pupil = black, with
 * dark keylines so the mark reads at belt-buckle size. Any element and
 * any placement (chest / forehead / buckle / custom) reuses this.
 */
/** Padded sigil footprint: tight viewBox grown by stroke half-width
 * (7-unit keyline) + 2% so centred strokes are never clipped flat
 * (nextgen-2 T1.4). Returns [vx, vy, vw, vh] of the padded box. */
export function paddedSigilBox(spec: MeyEmblemSpec): [number, number, number, number] {
  const [vx, vy, vw, vh] = spec.tightViewBox.split(" ").map(Number);
  const padX = 3.5 + vw * 0.02;
  const padY = 3.5 + vh * 0.02;
  return [vx - padX, vy - padY, vw + padX * 2, vh + padY * 2];
}

function sigilTexture(
  spec: MeyEmblemSpec,
  surroundColor: string,
  anisotropy = 8,
): SigilTexture {
  const [vx, vy, vw, vh] = paddedSigilBox(spec);
  const W = 1024;
  const H = Math.round((W * vh) / vw);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const s = W / vw;
  ctx.setTransform(s, 0, 0, s, -vx * s, -vy * s);
  const surround = new Path2D(spec.shape);
  ctx.fillStyle = surroundColor;
  ctx.fill(surround, "evenodd");
  ctx.strokeStyle = "#141014";
  ctx.lineWidth = 7;
  ctx.stroke(surround);
  const eye = new Path2D(spec.eye);
  ctx.fillStyle = "#ffffff";
  ctx.fill(eye);
  ctx.lineWidth = 5;
  ctx.stroke(eye);
  ctx.fillStyle = "#0c0c0e";
  ctx.beginPath();
  ctx.arc(spec.pupil.cx, spec.pupil.cy, spec.pupil.r, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return { tex, aspect: vh / vw };
}

/** Sigil plane mesh for a kit element at a given width. */
function SigilPlane({
  element,
  surround,
  width,
}: {
  element: string;
  surround: string;
  width: number;
}) {
  const spec = EMBLEMS[element as keyof typeof EMBLEMS] ?? EMBLEMS.sun;
  const maxAniso = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const { tex, aspect } = useMemo(
    () => sigilTexture(spec, surround, maxAniso),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec, surround, maxAniso],
  );
  const geo = useMemo(() => decalPlaneGeo(width, width * aspect), [width, aspect]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  );
}

function ProceduralEmblem({
  colors,
  def,
  skeleton,
  restInv,
  plan,
  gradientMap,
}: {
  colors: Colorway;
  def: PieceDef;
  gradientMap?: THREE.DataTexture;
} & MountCommon) {
  const shape = String(def.params?.shape ?? "star");
  const forehead = def.params?.mount === "forehead";
  const isSigil = shape === "sun-eye" || def.params?.sigil !== undefined;
  const lit = Number(def.params?.lit ?? 0) === 1;
  const maxAniso = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const sigilElement = String(def.params?.sigil ?? "sun");
  const sigilSpec =
    EMBLEMS[sigilElement as keyof typeof EMBLEMS] ?? EMBLEMS.sun;
  const legacyTex = useMemo(
    () =>
      isSigil
        ? sigilTexture(sigilSpec, colors.secondary, maxAniso).tex
        : shape === "s-shield"
          ? emblemShieldTexture(colors.primary, colors.accent, "S", maxAniso)
          : emblemTexture(shape, colors.secondary, Number(def.params?.pathSmooth ?? 0), maxAniso),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isSigil, sigilSpec, shape, colors.secondary, colors.primary, colors.accent, def.params?.pathSmooth, maxAniso],
  );
  // Dimensions first (frame smoothing needs the footprint): sigil
  // chest width scales with shoulder width (parity fix); legacy
  // shapes take `w`/`aspect` params (bat defaults stay legacy).
  const dims = useMemo(() => {
    const hs = plan.headScale;
    const uaR = plan.pos("upperarm_r");
    const uaL = plan.pos("upperarm_l");
    const shoulderW = uaR && uaL ? uaR.distanceTo(uaL) : 0.424;
    const chestW = Math.min(0.24, Math.max(0.12, shoulderW * 0.47));
    if (isSigil) {
      const [, , vw, vh] = paddedSigilBox(sigilSpec);
      const aspect = vh / vw;
      const w = forehead ? 0.046 * hs : chestW;
      return { w, h: w * aspect, hs };
    }
    if (forehead) return { w: 0.06, h: 0.06, hs };
    const w = Number(def.params?.w ?? (shape === "bat" ? 0.29 : shape === "s-shield" ? 0.28 : 0.21));
    const aspect = Number(def.params?.aspect ?? (shape === "bat" ? 0.58 : shape === "s-shield" ? 0.82 : 1));
    return { w, h: w * aspect, hs };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, isSigil, sigilSpec, forehead, shape, def.params?.w, def.params?.aspect]);
  // Seating frame (nextgen-2 T1.1): smoothed surface normal + skeleton-
  // referenced roll replacing the legacy hardcoded rx={-8}. The old
  // mount kept hit.point but discarded hit.normal for orientation —
  // the verified crooked-sigil root cause (Research A §B.1).
  const frameInfo = useMemo(() => {
    const head = plan.pos("Head") ?? new THREE.Vector3(0, 1.6, -0.017);
    const spine03 = plan.pos("spine_03") ?? new THREE.Vector3(0, 1.311, 0.007);
    const bones = forehead ? new Set(["Head"]) : new Set(["spine_02", "spine_03"]);
    const yOff = Number(def.params?.y ?? -0.001);
    const probePoint = forehead
      ? head.clone().add(new THREE.Vector3(0, 0.175 * dims.hs + 0.02, 0.112 * dims.hs + 0.3))
      : spine03.clone().add(new THREE.Vector3(0, yOff, 0.35));
    const refUp = forehead ? foreheadRefUp(plan) : chestRefUp(plan);
    const frame = computeSeatingFrame(plan.sources, bones, probePoint, refUp, dims.w, dims.h);
    const fallbackOrigin = forehead
      ? head.clone().add(new THREE.Vector3(0, 0.175 * dims.hs, 0.112 * dims.hs))
      : spine03.clone().add(new THREE.Vector3(0, yOff, 0.188));
    return { frame, bones, fallbackOrigin };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, forehead, dims.w, dims.h, dims.hs, def.params?.y]);
  const lift = Number(def.params?.lift ?? (forehead ? 0.008 : 0.014));
  // Bind-space skinned decal (T1.3): box-projected onto the bodysuit
  // shell with barycentric skin transfer — pose-proof by construction.
  const decal = useMemo(() => {
    if (!frameInfo.frame || !plan.skeleton) return null;
    const geo = projectSkinnedDecal(
      plan,
      sizedFrame(frameInfo.frame, dims.w, dims.h),
      { bones: frameInfo.bones, lift },
    );
    if (!geo) return null;
    const mat = lit && gradientMap
      ? new THREE.MeshToonMaterial({
          map: legacyTex!,
          transparent: true,
          gradientMap,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        })
      : new THREE.MeshBasicMaterial({
          map: legacyTex!,
          transparent: true,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        });
    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.name = "emblem-decal";
    mesh.renderOrder = 5;
    mesh.bind(plan.skeleton, plan.sources[0]?.bindMatrix ?? new THREE.Matrix4());
    return { mesh, geo };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, frameInfo.frame, frameInfo.bones, dims.w, dims.h, lift, legacyTex, lit, gradientMap]);
  // Numeric seating evidence for the harness (part-studio gates read it).
  useEffect(() => {
    if (!decal || !frameInfo.frame) return;
    try {
      const p = probeDecal(decal.geo, plan.sources, {
        origin: frameInfo.frame.origin,
        xAxis: frameInfo.frame.xAxis,
        yAxis: frameInfo.frame.yAxis,
        zAxis: frameInfo.frame.zAxis,
        width: dims.w,
        height: dims.h,
        bones: frameInfo.bones,
      });
      const w = window as unknown as Record<string, unknown>;
      const arr = (w.__foundryDecalProbes as unknown[] | undefined) ?? [];
      arr.push({ mount: forehead ? "forehead" : "chest", shape, projector: decal.geo.userData.projector ?? "box", ...p });
      w.__foundryDecalProbes = arr;
    } catch {
      /* probe is evidence, never render-blocking */
    }
  }, [decal, frameInfo.frame, frameInfo.bones, dims.w, dims.h, plan.sources, forehead, shape]);
  const planeGeo = useMemo(() => {
    const g = decalPlaneGeo(dims.w, dims.h);
    g.translate(0, 0, lift);
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dims.w, dims.h, lift]);
  if (decal) return <primitive object={decal.mesh} />;
  // Fallback: framed plane on the bone (frame quaternion, not rx=-8).
  const origin = frameInfo.frame ? frameInfo.frame.origin : frameInfo.fallbackOrigin;
  const quat = frameInfo.frame?.quaternion;
  const plane = (
    <mesh geometry={planeGeo}>
      {lit && gradientMap ? (
        <meshToonMaterial map={legacyTex!} transparent gradientMap={gradientMap} />
      ) : (
        <meshBasicMaterial map={legacyTex!} transparent toneMapped={false} />
      )}
    </mesh>
  );
  return forehead ? (
    <BoneMount skeleton={skeleton} restInv={restInv} boneName="Head" px={origin.x} py={origin.y} pz={origin.z} quaternion={quat} rx={-8}>
      {plane}
    </BoneMount>
  ) : (
    <BoneMount skeleton={skeleton} restInv={restInv} boneName="spine_03" px={origin.x} py={origin.y} pz={origin.z} quaternion={quat} rx={-8}>
      {plane}
    </BoneMount>
  );
}

/**
 * Flat 2D emblem verification (nextgen-2 T2.3): renders the emblem
 * ARTWORK itself, front-on and large, BEFORE seating — the owner
 * sequence "design flat -> verify flat -> seat -> worn close-up".
 * Legacy canvas shapes are square canvases (shown square); sigils
 * use their padded tight-box aspect.
 */
function StudioFlatEmblem({
  character,
  part,
}: {
  character: CharacterState;
  part: string;
}) {
  const maxAniso = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const entry =
    character.garments.find((g) => g.recipeId === part) ??
    character.face.marks.find((g) => g.recipeId === part);
  const def = entry ? pieceById(entry.recipeId) : undefined;
  const texInfo = useMemo(() => {
    if (!entry || !def) return null;
    const colors = entryPalette(character, entry);
    const params = { ...def.params, ...entry.params };
    const shape = String(params.shape ?? "star");
    const isSigil = shape === "sun-eye" || params.sigil !== undefined;
    if (isSigil) {
      const element = String(params.sigil ?? "sun");
      const spec = EMBLEMS[element as keyof typeof EMBLEMS] ?? EMBLEMS.sun;
      const { tex, aspect } = sigilTexture(spec, colors.secondary, maxAniso);
      return { tex, aspect };
    }
    if (shape === "s-shield") {
      return {
        tex: emblemShieldTexture(colors.primary, colors.accent, "S", maxAniso),
        aspect: 1,
      };
    }
    return {
      tex: emblemTexture(shape, colors.secondary, Number(params.pathSmooth ?? 0), maxAniso),
      aspect: 1,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character, part, maxAniso]);
  const geo = useMemo(
    () => (texInfo ? decalPlaneGeo(0.9, 0.9 * texInfo.aspect) : null),
    [texInfo],
  );
  if (!texInfo || !geo) return null;
  return (
    <mesh geometry={geo} position={[0, 1.25, 0]}>
      <meshBasicMaterial map={texInfo.tex} transparent toneMapped={false} />
    </mesh>
  );
}

function ProceduralBeard({
  colors,
  def,
  baseScene,
  gradientMap,
  skeleton,
  restInv,
  plan,
}: {
  colors: Colorway;
  def: PieceDef;
  baseScene: THREE.Object3D;
  gradientMap: THREE.DataTexture;
} & MountCommon) {
  const s = Number(def.params?.scale ?? 1);
  const mustache = Number(def.params?.mustache ?? 0) === 1;
  const eyes = Number(def.params?.eyes ?? 0) === 1;
  // Phase C.3: asset beard (rigged CC0 Hair_Beard) as base mass +
  // generated mustache/sideburn styling over it.
  const assetBeard = Number(def.params?.asset ?? 0) === 1;
  const sideburns = Number(def.params?.sideburns ?? 0) === 1;
  // Beard = BODY-DERIVED SHELL (redesign R1): head-region skin pushed
  // out along normals with a smooth cover ramp below the mouth line,
  // sideburn extension at the cheeks, and an explicit mouth cutout —
  // the shell inherits Head weights so it poses for free and fits any
  // head. Mustache = tapered profile sweep. No naked primitives.
  const anchor = useMemo(() => {
    const hs = plan.headScale;
    const head = plan.pos( "Head") ?? new THREE.Vector3(0, 1.6, -0.017);
    return { hs, head, pos: head.clone().add(new THREE.Vector3(0, 0, 0.059 * hs)) };
  }, [restInv]);
  const k = s * anchor.hs;
  const beardShells = useMemo(() => {
    if (assetBeard) return new THREE.Group();
    const H = anchor.head;
    const hs = anchor.hs;
    const centre = H.clone().add(new THREE.Vector3(0, 0.08 * hs, 0.01 * hs));
    const mouth = H.clone().add(new THREE.Vector3(0, 0.038 * hs, 0.105 * hs));
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const shells = buildGarment(plan, {
      mask: (pos, domBone) => {
        if (domBone !== "Head") return 0;
        const rel = pos.clone().sub(centre);
        // jaw cover: full below the mouth line, wide smooth ramp up to it
        let c = Math.min(1, Math.max(0, (H.y + 0.045 * hs - pos.y) / (0.055 * hs)));
        // sideburns: cheek sides extend the cover upward toward ears
        const side =
          sstep(0.045 * hs, 0.062 * hs, Math.abs(rel.x)) *
          Math.min(1, Math.max(0, (H.y + 0.115 * hs - pos.y) / (0.03 * hs))) *
          Math.min(1, Math.max(0, (pos.y - (H.y - 0.03 * hs)) / (0.03 * hs)));
        c = Math.max(c, side);
        // mouth cutout ellipsoid — lips/nose stay visible
        const e =
          Math.pow((pos.x - mouth.x) / (0.036 * hs), 2) +
          Math.pow((pos.y - mouth.y) / (0.021 * hs), 2) +
          Math.pow((pos.z - mouth.z) / (0.045 * hs), 2);
        c *= sstep(0.65, 1.35, e);
        // fade out the back of the skull / neck
        c *= Math.min(1, Math.max(0, (rel.z + 0.055 * hs) / (0.045 * hs)));
        return c * Math.min(1, 0.55 + 0.45 * s);
      },
      offset: 0.009 * s,
      smoothing: 4,
      edgeThreshold: 0.35,
    }).shells;
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: colors.primary, gradientMap });
    for (const sh of shells) {
      const m = new THREE.SkinnedMesh(sh.geo, mat);
      m.name = "beard-shell";
      m.bind(skeleton, sh.bindMatrix);
      group.add(m);
    }
    return group;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, skeleton, anchor.head, anchor.hs, colors.primary, gradientMap, s, assetBeard]);
  const mustacheGeo = useMemo(() => {
    const hs = anchor.hs;
    const pts = [-0.042, -0.02, 0, 0.02, 0.042].map(
      (x, i) =>
        new THREE.Vector3(
          x * hs,
          [0.054, 0.047, 0.045, 0.047, 0.054][i] * hs,
          [0.05, 0.057, 0.06, 0.057, 0.05][i] * hs,
        ),
    );
    const radii = [0.0025, 0.0085, 0.011, 0.0085, 0.0025].map((r) => r * hs * s);
    return profileSweep(pts, radii, 10, 0.55);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor.hs, s]);
  const eyeGeo = useMemo(() => discGeo(0.0075 * anchor.hs, 14), [anchor.hs]);
  const sideburnGeos = useMemo(() => {
    if (!sideburns) return [] as THREE.BufferGeometry[];
    const hs = anchor.hs;
    return ([-1, 1] as const).map((side) => {
      const pts = [
        new THREE.Vector3(side * 0.058 * hs, 0.105 * hs, 0.038 * hs),
        new THREE.Vector3(side * 0.064 * hs, 0.062 * hs, 0.046 * hs),
        new THREE.Vector3(side * 0.056 * hs, 0.018 * hs, 0.044 * hs),
      ];
      return profileSweep(pts, [0.005, 0.008, 0.004].map((rr) => rr * hs * s), 8, 0.6);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor.hs, s, sideburns]);
  return (
    <>
      {assetBeard ? (
        <GlbPiece url="/models/hair/hair-beard.glb" skeleton={skeleton} tint={colors.primary} gradientMap={gradientMap} fitScale={anchor.hs} fitCentre={anchor.head} />
      ) : (
        <primitive object={beardShells} />
      )}
    <BoneMount skeleton={skeleton} restInv={restInv} boneName="Head" px={anchor.pos.x} py={anchor.pos.y} pz={anchor.pos.z}>
      {sideburns
        ? sideburnGeos.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshToonMaterial color={colors.primary} gradientMap={gradientMap} />
            </mesh>
          ))
        : null}
      {mustache ? (
        <mesh geometry={mustacheGeo}>
          <meshToonMaterial color={colors.primary} gradientMap={gradientMap} />
        </mesh>
      ) : null}
      {eyes
        ? ([-1, 1] as const).map((side) => (
            <mesh
              key={side}
              geometry={eyeGeo}
              position={[side * 0.034 * anchor.hs, 0.09 * anchor.hs, 0.056 * anchor.hs]}
              rotation={[-0.3, side * 0.25, 0]}
            >
              {/* disc geometry from @foundry/sculpt (audit-clean) */}
              <meshBasicMaterial color="#3a7bd5" toneMapped={false} />
            </mesh>
          ))
        : null}
    </BoneMount>
    </>
  );
}

function ProceduralDevice({
  colors,
  baseScene,
  skeleton,
  restInv,
  plan,
}: {
  colors: Colorway;
  baseScene: THREE.Object3D;
} & MountCommon) {
  // Phase C garment engine: wrist device = rimmed forearm shell on
  // layer rung 1 (effective offset 0.0075, above the sleeve), screen
  // seated on the BVH surface point lifted along its normal.
  const screenOuterGeo = useMemo(() => decalPlaneGeo(0.095, 0.06), []);
  const screenInnerGeo = useMemo(() => decalPlaneGeo(0.045, 0.026), []);
  const parts = useMemo(() => {
    const elbow = plan.pos("lowerarm_l");
    const wrist = plan.pos("hand_l");
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    let shellGroup = new THREE.Group();
    let screenPos = new THREE.Vector3(0.63, 1.45, 0.01);
    let screenEuler: [number, number, number] = [0, 0, 0];
    if (elbow && wrist) {
      const axisDir = wrist.clone().sub(elbow);
      const len = axisDir.length();
      axisDir.normalize();
      const sector = new THREE.Vector3(0, 0.5, 0.866).normalize();
      const garment = buildGarment(plan, {
        mask: (p, dom) => {
          if (dom !== "lowerarm_l") return 0;
          const rel = p.clone().sub(elbow);
          const t = rel.dot(axisDir) / len;
          const radial = rel.clone().add(axisDir.clone().multiplyScalar(-t * len));
          const rl = radial.length();
          if (rl < 1e-5) return 0;
          const ang = radial.divideScalar(rl).dot(sector);
          return (
            sstep(0.3, 0.62, ang) *
            sstep(0.14, 0.3, t) *
            sstep(0.86, 0.66, t)
          );
        },
        offset: 0.004,
        layer: 1,
        smoothing: 2,
        edgeThreshold: 0.35,
        rimWidth: 0.15,
      });
      const mat = new THREE.MeshToonMaterial({ color: colors.primary });
      shellGroup = new THREE.Group();
      for (const sh of [...garment.shells, ...garment.rimShells]) {
        const m = new THREE.SkinnedMesh(sh.geo, mat);
        m.name = "device-shell";
        m.bind(skeleton, sh.bindMatrix);
        shellGroup.add(m);
      }
      const axisPt = elbow.clone().lerp(wrist, 0.45);
      const hit = closestPointOnSurface(
        plan.sources,
        new Set(["lowerarm_l"]),
        axisPt.clone().add(sector.clone().multiplyScalar(0.3)),
      );
      const normal = hit ? hit.normal : sector;
      screenPos = hit
        ? hit.point.clone().addScaledVector(normal, 0.0095)
        : axisPt.clone().add(sector.clone().multiplyScalar(0.05));
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      const e = new THREE.Euler().setFromQuaternion(q, "XYZ");
      const deg = (r: number) => (r * 180) / Math.PI;
      screenEuler = [deg(e.x), deg(e.y), deg(e.z)];
    }
    return { shellGroup, screenPos, screenEuler };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, skeleton, colors.primary]);
  return (
    <>
      <primitive object={parts.shellGroup} />
      <BoneMount skeleton={skeleton} restInv={restInv} boneName="lowerarm_l" px={parts.screenPos.x} py={parts.screenPos.y} pz={parts.screenPos.z} rx={parts.screenEuler[0]} ry={parts.screenEuler[1]} rz={parts.screenEuler[2]}>
        <mesh geometry={screenOuterGeo} position={[0, 0, 0.0015]}>
          <meshBasicMaterial color="#12060a" toneMapped={false} />
        </mesh>
        <mesh geometry={screenInnerGeo} position={[0, 0, 0.003]}>
          <meshBasicMaterial color={colors.secondary} toneMapped={false} />
        </mesh>
      </BoneMount>
    </>
  );
}

function ProceduralProp({
  colors,
  def,
  baseScene,
  skeleton,
  restInv,
  plan,
  gripMounts,
}: {
  colors: Colorway;
  def: PieceDef;
  baseScene: THREE.Object3D;
} & MountCommon) {
  const style = String(def.params?.style ?? "energy");
  const isEnergy = style === "energy";
  // Handedness (Node ground truth): hand_r rest x −0.212 = SCREEN-LEFT
  // (character's right hand, slot "prop"); hand_l = screen-right
  // (slot "propLeft"). Grip rotation is authored per piece in
  // mountRx/Ry/Rz degrees — the blade must end posed correctly, which
  // ?debugPose=1 hand quaternions let us solve instead of guessing.
  const boneName = def.slot === "propLeft" ? "hand_l" : "hand_r";
  const foreBone = def.slot === "propLeft" ? "lowerarm_l" : "lowerarm_r";
  // Phase D: target-solved grip mount wins over piece mount params
  const solvedMount =
    def.slot === "propLeft" ? gripMounts?.left : gripMounts?.right;
  const mRx = solvedMount ? solvedMount[0] : Number(def.params?.mountRx ?? 0);
  const mRy = solvedMount ? solvedMount[1] : Number(def.params?.mountRy ?? 0);
  const mRz = solvedMount ? solvedMount[2] : Number(def.params?.mountRz ?? 0);
  // Grip point measured: hand rest extended along the forearm axis —
  // adapts to any arm length/proportion (no hardcoded ±0.82).
  const grip = useMemo(() => {
    const hand = plan.pos( boneName);
    const fore = plan.pos( foreBone);
    if (!hand || !fore) return new THREE.Vector3(def.slot === "propLeft" ? 0.82 : -0.82, 1.44, 0);
    const dir = hand.clone().sub(fore).normalize();
    return hand.clone().add(dir.multiplyScalar(0.114));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restInv, boneName, foreBone]);
  // Phase C garment engine: wrist cuff = rimmed shell on layer
  // rung 1 (effective offset 0.011 — above the bodysuit sleeve even
  // at cover-ramp edges; fixes the Phase B buried-cuff class).
  const cuffGroup = useMemo(() => {
    const group = new THREE.Group();
    if (!isEnergy) return group;
    const fore = plan.pos("lowerarm_r");
    const hand = plan.pos("hand_r");
    if (!fore || !hand) return group;
    const axisDir = hand.clone().sub(fore);
    const len = axisDir.length();
    axisDir.normalize();
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const garment = buildGarment(plan, {
      mask: (p, dom) => {
        if (dom !== "lowerarm_r") return 0;
        const t = p.clone().sub(fore).dot(axisDir) / len;
        return sstep(0.58, 0.72, t) * sstep(1.02, 0.92, t);
      },
      offset: 0.0075,
      layer: 1,
      smoothing: 3,
      edgeThreshold: 0.4,
      rimWidth: 0.18,
    });
    const mat = new THREE.MeshToonMaterial({ color: "#17171c" });
    for (const sh of [...garment.shells, ...garment.rimShells]) {
      const m = new THREE.SkinnedMesh(sh.geo, mat);
      m.name = "wrist-cuff-shell";
      m.bind(skeleton, sh.bindMatrix);
      group.add(m);
    }
    return group;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEnergy, plan, skeleton]);
  // Prop assemblies (Phase C.4): lofted/sculpted geometries from
  // @foundry/props — no naked primitives in components.
  const propGeos = useMemo(
    () =>
      isEnergy
        ? {
            hilt: hiltGeometry(),
            core: energyCoreGeometry(),
            mid: energyMidGeometry(),
            glow: energyGlowGeometry(),
            tip: energyTipGeometry(),
            guard: null,
            blade: null,
            edge: null,
            swordTip: null,
          }
        : {
            hilt: hiltGeometry(),
            core: null,
            mid: null,
            glow: null,
            tip: null,
            guard: guardGeometry(),
            blade: swordBladeGeometry(),
            edge: swordEdgeGeometry(),
            swordTip: swordTipGeometry(),
          },
    [isEnergy],
  );
  return (
    <>
    <BoneMount skeleton={skeleton} restInv={restInv} boneName={boneName} px={grip.x} py={grip.y} pz={grip.z} rx={mRx} ry={mRy} rz={mRz}>
      <group>
        <mesh geometry={propGeos.hilt}>
          <meshToonMaterial color={isEnergy ? "#3a0d12" : "#b9bfc7"} />
        </mesh>
        {isEnergy ? (
          <>
            {/* white-hot core inside the coloured blade + soft glow */}
            <mesh geometry={propGeos.core!} position={[0, 0.05, 0]}>
              <meshBasicMaterial color="#ffe9ee" toneMapped={false} />
            </mesh>
            <mesh geometry={propGeos.mid!} position={[0, 0.05, 0]}>
              <meshBasicMaterial color={colors.primary} toneMapped={false} />
            </mesh>
            <mesh geometry={propGeos.glow!} position={[0, 0.05, 0]}>
              <meshBasicMaterial color={colors.primary} transparent opacity={0.2} toneMapped={false} />
            </mesh>
            {/* tapered energy tip */}
            <mesh geometry={propGeos.tip!} position={[0, 0.84, 0]} scale={[1, 1, 0.35]}>
              <meshBasicMaterial color={colors.primary} toneMapped={false} />
            </mesh>
          </>
        ) : (
          <>
            <mesh geometry={propGeos.guard!} position={[0, 0.1, 0]}>
              <meshToonMaterial color="#d7dde5" />
            </mesh>
            <mesh geometry={propGeos.blade!} position={[0, 0.06, 0]}>
              <meshToonMaterial color="#2b2f36" />
            </mesh>
            {/* polished cutting edge along the blade */}
            <mesh geometry={propGeos.edge!} position={[0, 0.06, 0]}>
              <meshBasicMaterial color="#eef2f6" toneMapped={false} />
            </mesh>
            <mesh geometry={propGeos.swordTip!} position={[0, 0.82, 0]} scale={[1, 1, 0.3]}>
              <meshToonMaterial color="#2b2f36" />
            </mesh>
          </>
        )}
      </group>
    </BoneMount>
    {isEnergy ? <primitive object={cuffGroup} /> : null}
    </>
  );
}

/**
 * Ear cowl (round-2 generation gap): body-derived head shell with
 * analytic openings — brow line, twin eye ellipsoids, nose strip,
 * mouth/chin oval — plus SDF-sculpted ear fins seated on the skull.
 * The shell inherits Head weights so it poses for free; ears ride a
 * Head BoneMount. Neck band covers the collar junction.
 * Measurements (male base, rel Head bone, hs≈0.99): head top +0.21,
 * front z to +0.133 (nose), eye band ~+0.06, mouth ~0.0, chin -0.04.
 */
function ProceduralCowl({
  colors,
  def,
  gradientMap,
  skeleton,
  restInv,
  plan,
}: {
  colors: Colorway;
  def: PieceDef;
  gradientMap: THREE.DataTexture;
} & MountCommon) {
  const earH = Number(def.params?.earHeight ?? 0.125);
  const earsOn = Number(def.params?.ears ?? 1) === 1;
  // subdivide: skin-weight-safe source subdivision levels (0..3,
  // default 0 = legacy) so the mask cut edge resolves finer than
  // the base triangulation (round-2 cheek stair-step evidence).
  const cowlSubdivide = Number(def.params?.subdivide ?? 0);
  const anchor = useMemo(() => {
    const hs = plan.headScale;
    const head = plan.pos("Head") ?? new THREE.Vector3(0, 1.6, -0.017);
    return { hs, head };
  }, [plan]);
  const shells = useMemo(() => {
    const H = anchor.head;
    const hs = anchor.hs;
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const spine03 = plan.pos("spine_03") ?? new THREE.Vector3(0, 1.311, 0.007);
    const garment = buildGarment(plan, {
      mask: (pos, domBone) => {
        const rel = pos.clone().sub(H);
        if (domBone === "neck_01") {
          // collar band: full cover over the upper neck (overlapping
          // the head shell so no seam gap), fading out low on traps.
          // Ramp sits lower than loop2 (skin strip at the neck_01
          // dominant band just above the suit neckline).
          return sstep(-0.19 * hs, -0.135 * hs, rel.y);
        }
        if (domBone === "spine_03" || domBone.startsWith("clavicle_")) {
          // trapezius yoke: closes the skin triangle between collar
          // and suit neckline (front + back, near the neck axis)
          const dy = pos.y - spine03.y;
          const r = Math.hypot(pos.x, pos.z - spine03.z);
          return (
            sstep(0.01 * hs, 0.04 * hs, dy) *
            sstep(0.24 * hs, 0.15 * hs, r) *
            sstep(0.1 * hs, 0.05 * hs, pos.z - (H.z + 0.06 * hs))
          );
        }
        if (domBone !== "Head") return 0;
        let c = 1;
        const ax = Math.abs(rel.x);
        // lower-face opening: front-centre below the brow line
        // (measured: eyes rel y +0.088, brow +0.105, mouth +0.015)
        const belowBrow = sstep(0.104 * hs, 0.068 * hs, rel.y);
        const centreFront =
          sstep(0.056 * hs, 0.03 * hs, ax) * sstep(-0.01 * hs, 0.045 * hs, rel.z);
        // nose strip stays covered: narrow SHORT bridge between the
        // eyes (tip + nostrils exposed — long strip read as a beak
        // in profile, round-2 loop1 evidence)
        const noseStrip =
          sstep(0.014 * hs, 0.006 * hs, ax) *
          // V-pointed bottom: centre extends lowest (DK nose piece)
          sstep(0.05 * hs + ax * 1.1, 0.064 * hs + ax * 1.1, rel.y) *
          sstep(0.03 * hs, 0.07 * hs, rel.z);
        c *= 1 - belowBrow * centreFront * (1 - noseStrip * 0.92);
        // eye openings (twin ellipsoids at the measured eye band)
        for (const side of [-1, 1]) {
          const e =
            Math.pow((rel.x - side * 0.033 * hs) / (0.024 * hs), 2) +
            Math.pow((rel.y - 0.09 * hs) / (0.0145 * hs), 2) +
            Math.pow((rel.z - 0.09 * hs) / (0.06 * hs), 2);
          c *= sstep(0.6, 1.25, e);
        }
        // explicit mouth/chin oval cut (front only)
        const m =
          Math.pow(rel.x / (0.041 * hs), 2) +
          Math.pow((rel.y - 0.006 * hs) / (0.042 * hs), 2) +
          Math.pow((rel.z - 0.055 * hs) / (0.075 * hs), 2);
        c *= Math.max(sstep(0.75, 1.35, m), sstep(0.05 * hs, -0.01 * hs, rel.z));
        return c;
      },
      offset: 0.008,
      smoothing: 3,
      edgeThreshold: 0.38,
      rimWidth: 0.1,
      subdivide: cowlSubdivide > 0 ? cowlSubdivide : undefined,
    });
    const group = new THREE.Group();
    // DoubleSide: shell folds at jaw/crease angles show backfaces
    const mat = new THREE.MeshToonMaterial({ color: colors.primary, gradientMap, side: THREE.DoubleSide });
    for (const sh of [...garment.shells, ...garment.rimShells]) {
      const m = new THREE.SkinnedMesh(sh.geo, mat);
      m.name = "cowl-shell";
      m.bind(skeleton, sh.bindMatrix);
      group.add(m);
    }
    return group;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, skeleton, anchor.head, anchor.hs, colors.primary, gradientMap, cowlSubdivide]);
  const earGeo = useMemo(() => earFinGeometry(earH, 0.052, 0.02), [earH]);
  const H = anchor.head;
  const hs = anchor.hs;
  return (
    <>
      <primitive object={shells} />
      {earsOn
        ? ([-1, 1] as const).map((side) => (
            <BoneMount
              key={side}
              skeleton={skeleton}
              restInv={restInv}
              boneName="Head"
              px={H.x + side * 0.052 * hs}
              py={H.y + 0.15 * hs}
              pz={H.z - 0.005 * hs}
              rx={-6}
              rz={side === 1 ? -7 : 7}
            >
              <mesh geometry={earGeo}>
                <meshToonMaterial color={colors.primary} gradientMap={gradientMap} />
              </mesh>
            </BoneMount>
          ))
        : null}
    </>
  );
}

/**
 * Fin gauntlets (round-2 generation gap): forearm armour shells +
 * glove shells (hand/fingers) on layer rung 1, with SDF fin blades
 * seated along the dorsal forearm edge. Blade mounts ride the
 * lowerarm bone at measured axis points; rest +Y is dorsal, which
 * becomes the lateral outer edge once the arm hangs.
 */
function ProceduralGauntlet({
  colors,
  def,
  gradientMap,
  skeleton,
  restInv,
  plan,
}: {
  colors: Colorway;
  def: PieceDef;
  gradientMap: THREE.DataTexture;
} & MountCommon) {
  const finCount = Math.max(0, Math.round(Number(def.params?.fins ?? 3)));
  const finScale = Number(def.params?.finSize ?? 1);
  const sstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const shells = useMemo(() => {
    const group = new THREE.Group();
    // DoubleSide: thumb-crease folds culled to skin slits (loop5-6)
    const gauntletMat = new THREE.MeshToonMaterial({ color: colors.primary, gradientMap, side: THREE.DoubleSide });
    for (const side of ["l", "r"] as const) {
      const elbow = plan.pos(`lowerarm_${side}`);
      const wrist = plan.pos(`hand_${side}`);
      if (!elbow || !wrist) continue;
      const axisDir = wrist.clone().sub(elbow);
      const len = axisDir.length();
      axisDir.normalize();
      const fingerRe = new RegExp(`^(hand_|index_|middle_|ring_|pinky_|thumb_)`);
      const garment = buildGarment(plan, {
        mask: (p, dom) => {
          if (dom === `lowerarm_${side}`) {
            const t = p.clone().sub(elbow).dot(axisDir) / len;
            // extend past the wrist bone so the glove shell overlaps
            // it (loop1 skin wrist-gap evidence)
            return Math.max(
              sstep(0.08, 0.2, t) * sstep(1.04, 0.94, t),
              sstep(0.84, 0.96, t),
            );
          }
          if (dom.endsWith(`_${side}`) && fingerRe.test(dom)) return 1;
          return 0;
        },
        // thicker offset + light smoothing: curled grip fingers
        // poked through at 0.005/3-iter (smoothing cuts creases)
        offset: 0.014,
        layer: 1,
        smoothing: 0,
        edgeThreshold: 0.4,
        rimWidth: 0.14,
      });
      for (const sh of [...garment.shells, ...garment.rimShells]) {
        const m = new THREE.SkinnedMesh(sh.geo, gauntletMat);
        m.name = "gauntlet-shell";
        m.bind(skeleton, sh.bindMatrix);
        group.add(m);
      }
    }
    return group;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, skeleton, colors.primary, gradientMap]);
  const finGeo = useMemo(
    () => finBladeGeometry(0.062 * finScale, 0.052 * finScale, 0.009 * finScale),
    [finScale],
  );
  const finTs = finCount === 3 ? [0.3, 0.52, 0.74] : finCount === 2 ? [0.38, 0.66] : finCount === 4 ? [0.22, 0.42, 0.62, 0.8] : finCount === 1 ? [0.5] : [];
  const finColor = ensureContrast(colors.secondary, colors.primary);
  return (
    <>
      <primitive object={shells} />
      {(["l", "r"] as const).flatMap((side) => {
        const elbow = plan.pos(`lowerarm_${side}`);
        const wrist = plan.pos(`hand_${side}`);
        if (!elbow || !wrist) return [];
        return finTs.map((t) => {
          const pt = elbow.clone().lerp(wrist, t).add(new THREE.Vector3(0, 0.04, -0.004));
          return (
            <BoneMount
              key={`${side}-${t}`}
              skeleton={skeleton}
              restInv={restInv}
              boneName={`lowerarm_${side}`}
              px={pt.x}
              py={pt.y}
              pz={pt.z}
              rz={90}
            >
              <mesh geometry={finGeo}>
                <meshToonMaterial color={finColor} gradientMap={gradientMap} />
              </mesh>
            </BoneMount>
          );
        });
      })}
    </>
  );
}

/**
 * Armored knee boots (round-2): conforming shells — calf shaft from
 * just below the knee to the ankle + full foot shell — replace the
 * ranger-boot GLB whose foot volume let base toes/heel poke out at
 * yawed stances (loop1 side-view evidence). `shaft` = axis fraction
 * where the boot top starts (0 = knee joint).
 */
function ProceduralBoot({
  colors,
  def,
  gradientMap,
  skeleton,
  plan,
}: {
  colors: Colorway;
  def: PieceDef;
  gradientMap: THREE.DataTexture;
} & MountCommon) {
  const shaft = Number(def.params?.shaft ?? 0.06);
  const bootSmoothing = Number(def.params?.smoothing ?? 3);
  const bootLift = Number(def.params?.lift ?? 0);
  const bootTopPoint = Number(def.params?.topPoint ?? 0);
  const bootSubdivide = Number(def.params?.subdivide ?? 0);
  const bootRim = Number(def.params?.rim ?? 0.16);
  const bootBoundarySmooth = Number(def.params?.boundarySmooth ?? 0);
  const shells = useMemo(() => {
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: colors.primary, gradientMap, side: THREE.DoubleSide });
    for (const side of ["l", "r"] as const) {
      const spec = bootGarmentSpec(plan, side, { shaft, smoothing: bootSmoothing, lift: bootLift, topPoint: bootTopPoint, subdivide: bootSubdivide, rim: bootRim, boundarySmooth: bootBoundarySmooth });
      if (!spec) continue;
      const garment = buildGarment(plan, spec);
      for (const sh of [...garment.shells, ...garment.rimShells]) {
        const m = new THREE.SkinnedMesh(sh.geo, mat);
        m.name = "boot-shell";
        m.bind(skeleton, sh.bindMatrix);
        group.add(m);
      }
    }
    return group;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, skeleton, colors.primary, gradientMap, shaft, bootSmoothing, bootLift, bootTopPoint, bootSubdivide, bootRim, bootBoundarySmooth]);
  return <primitive object={shells} />;
}

/**
 * Forehead curl (round-3): tapered profile sweep from the measured
 * hairline (front-centre lowest hair verts rel Head y≈0.166,
 * z≈0.084 — loop-6 probe) hooking down onto the forehead. Rides a
 * Head BoneMount like the mustache sweep.
 */
function ProceduralForecurl({
  colors,
  def,
  gradientMap,
  skeleton,
  restInv,
  plan,
}: {
  colors: Colorway;
  def: PieceDef;
  gradientMap: THREE.DataTexture;
} & MountCommon) {
  const size = Number(def.params?.size ?? 1);
  const anchor = useMemo(() => {
    const hs = plan.headScale;
    const head = plan.pos("Head") ?? new THREE.Vector3(0, 1.6, -0.017);
    return { hs, head };
  }, [plan]);
  const curlGeo = useMemo(() => {
    const hs = anchor.hs * size;
    // centreline seated ~3mm proud of measured forehead skin
    // (front z per y-bin probe: .110 @y.135, .107 @y.145,
    // .099 @y.165 rel Head — loop-6 pts at z<=.104 were buried)
    const pts = [
      new THREE.Vector3(0.0, 0.17, 0.102),
      new THREE.Vector3(0.001, 0.16, 0.107),
      new THREE.Vector3(0.0, 0.151, 0.11),
      new THREE.Vector3(-0.002, 0.144, 0.111),
      new THREE.Vector3(-0.005, 0.14, 0.109),
      new THREE.Vector3(-0.007, 0.141, 0.104),
    ].map((p) => p.multiplyScalar(hs));
    const radii = [0.0034, 0.0036, 0.0034, 0.003, 0.0026, 0.002].map((r) => r * hs);
    return profileSweep(pts, radii, 8, 0.8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor.hs, size]);
  const H = anchor.head;
  return (
    <BoneMount skeleton={skeleton} restInv={restInv} boneName="Head" px={H.x} py={H.y} pz={H.z}>
      <mesh geometry={curlGeo}>
        <meshToonMaterial color={colors.primary} gradientMap={gradientMap} />
      </mesh>
    </BoneMount>
  );
}

/**
 * Generated hair mass (restart round): body-derived scalp shell above
 * an azimuth hairline curve (`hairMassGarmentSpec`, garment.ts) —
 * replaces the high asset hairline for slicked styles. Crown volume
 * lift + strand-groove vertex colours; skinned shells bind straight
 * to the body skeleton like trunks/boots. Part-studio ghost seating
 * probe is published to `window.__foundryHairProbe` for the CLI
 * scenario gates (part-scenarios/hair-mass-slick.json).
 */
function ProceduralHairMass({
  colors,
  def,
  gradientMap,
  skeleton,
  plan,
}: {
  colors: Colorway;
  def: PieceDef;
  gradientMap: THREE.DataTexture;
} & MountCommon) {
  const shells = useMemo(() => {
    const num = (k: keyof HairMassParams) =>
      def.params?.[k] !== undefined ? Number(def.params[k]) : undefined;
    const params: HairMassParams = {
      front: num("front"),
      temple: num("temple"),
      sideburn: num("sideburn"),
      side: num("side"),
      nape: num("nape"),
      dip: num("dip"),
      offset: num("offset"),
      volume: num("volume"),
      subdivide: num("subdivide"),
      smoothing: num("smoothing"),
    };
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({
      color: colors.primary,
      gradientMap,
      vertexColors: true,
    });
    const garment = buildGarment(plan, hairMassGarmentSpec(plan, params));
    for (const sh of garment.shells) {
      // post-extraction boundary smoothing: extraction smooths the
      // FULL geo before the mask cut, so the kept edge still teeths
      // at triangle scale (probed: subdivision alone plateaus ~3.5mm
      // waviness by sub2). Smoothing the kept index pulls boundary
      // verts along the surface and rounds the hairline teeth.
      smoothPositions(sh.geo, 3, 0.5);
      hairCrownLift(sh.geo, plan, params.volume ?? 0.004);
      hairStrandColors(sh.geo, plan);
      const m = new THREE.SkinnedMesh(sh.geo, mat);
      m.name = "hair-mass-shell";
      m.bind(skeleton, sh.bindMatrix);
      group.add(m);
    }
    // ghost-mannequin seating evidence for the part-studio gates
    if (typeof window !== "undefined" && garment.shells[0]) {
      try {
        const seating = probeSeating(
          garment.shells[0].geo,
          plan.sources,
          new Set(["Head"]),
        );
        (window as unknown as Record<string, unknown>).__foundryHairProbe = seating;
      } catch {
        // probe is evidence only — never break the render for it
      }
    }
    return group;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, skeleton, colors.primary, gradientMap, def.params]);
  return <primitive object={shells} />;
}

/**
 * Trunks / shorts layer (round-3): body-derived hip shell worn over
 * the bodysuit — waistband ring + thigh cuffs with a shaped hem
 * (front point drops lowest, inner thigh cuts highest). Mask lives
 * in garment.ts (`trunksGarmentSpec`, probe-tested); this component
 * only binds shells to the skeleton, like boot/gauntlet.
 */
function ProceduralTrunks({
  colors,
  def,
  gradientMap,
  skeleton,
  plan,
}: {
  colors: Colorway;
  def: PieceDef;
  gradientMap: THREE.DataTexture;
} & MountCommon) {
  const shells = useMemo(() => {
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: colors.primary, gradientMap, side: THREE.DoubleSide });
    const garment = buildGarment(
      plan,
      trunksGarmentSpec(plan, {
        top: Number(def.params?.top ?? 0.05),
        dropFrac: Number(def.params?.dropFrac ?? 0.3),
        frontBoost: Number(def.params?.frontBoost ?? 0.12),
        innerRise: Number(def.params?.innerRise ?? 0.06),
        backRise: Number(def.params?.backRise ?? 0.03),
      }),
    );
    for (const sh of [...garment.shells, ...garment.rimShells]) {
      const m = new THREE.SkinnedMesh(sh.geo, mat);
      m.name = "trunks-shell";
      m.bind(skeleton, sh.bindMatrix);
      group.add(m);
    }
    return group;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, skeleton, colors.primary, gradientMap, def.params]);
  return <primitive object={shells} />;
}

/** White bodysuit (bone-weighted shell) + knee shells + surface seams:
 * every detail is body-derived or surface-projected (R2 standard). */
function BodysuitPiece({
  baseScene,
  skeleton,
  restInv,
  plan,
  colors,
  gradientMap,
  def,
}: {
  baseScene: THREE.Object3D;
  colors: Colorway;
  gradientMap: THREE.DataTexture;
  def?: PieceDef;
} & MountCommon) {
  // `armor: 1` param (suit-armored recipe): segmented torso plates +
  // shoulder pauldrons as rimmed body-derived shells over the suit.
  const armorOn = Number(def?.params?.armor ?? 0) === 1;
  // Round-3: smooth-suit heroes (no reference knee pads / limb piping)
  // opt out via params — defaults preserve every existing hero.
  const kneesOn = Number(def?.params?.knees ?? 1) === 1;
  const seamsMode = String(def?.params?.seams ?? "all");
  // Smooth-suit heroes (restart round: plain spandex, no sculpted abs
  // panel shading / groove lines in the reference) opt out of the
  // abs panel vertex colours via `panels: 0` — default legacy on.
  const panelsOn = Number(def?.params?.panels ?? 1) === 1;
  // Per-hero dial for the material-preset normal strength (smooth
  // spandex reads at ~0.1 where the fabric default 0.32 grains).
  const normalScaleOverride =
    def?.params?.normalScale !== undefined
      ? Number(def.params.normalScale)
      : undefined;
  // scoop neckline params (restart R5; see necklineCover)
  const necklineFront =
    def?.params?.neckline !== undefined ? Number(def.params.neckline) : undefined;
  const necklineSide =
    def?.params?.neckSide !== undefined ? Number(def.params.neckSide) : undefined;
  const necklineBack =
    def?.params?.neckBack !== undefined ? Number(def.params.neckBack) : undefined;
  const suitSubdivide =
    def?.params?.subdivide !== undefined ? Number(def.params.subdivide) : 0;
  const suitBoundarySmooth =
    def?.params?.boundarySmooth !== undefined
      ? Number(def.params.boundarySmooth)
      : undefined;
  const maxAniso = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  // Material presets (nextgen-2 T5.2): palette-role normal detail —
  // suit weave / armor carbon via seeded procedural maps (CC0 maps
  // vendored alongside; procedural is the deterministic default).
  const suitPreset = materialPreset(
    (def?.params?.material as MaterialPresetId | undefined) ?? "fabric",
  );
  const suitNormalTex = useMemo(
    () =>
      dataTextureFromPixels(presetNormalData(suitPreset.id, 256, 66), {
        anisotropy: maxAniso,
        // body UVs span 0..1 over the whole figure: repeat so weave
        // cells land at ~2mm, not 5cm blotches (A/B-verified)
        repeat: 28,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [suitPreset.id, maxAniso],
  );
  const trimTex = useMemo(() => {
    const t = trimStripData(1024, 128);
    return {
      albedo: dataTextureFromPixels(t.albedo, { srgb: true, anisotropy: maxAniso }),
      normal: dataTextureFromPixels(t.normal, { anisotropy: maxAniso }),
    };
  }, [maxAniso]);
  // Phase C garment engine: bodysuit = bone-weighted inflated shells
  // (layer 0) with abs panel vertex colours; seams are BVH surface
  // curves lifted onto the sleeve surface; knee pads are rimmed
  // shells on layer rung 2.
  const SUIT_INFLATION = 0.006;
  const model = useMemo(() => {
    const garment = buildGarment(plan, {
      kind: "bodysuit",
      mask: () => 1,
      offset: SUIT_INFLATION,
      // scoop neckline (restart R5): opt-in via `neckline` param
      // (front cut metres rel spine_03); undefined = legacy boundary
      topCut:
        necklineFront !== undefined
          ? necklineCover(plan, {
              front: necklineFront,
              side: necklineSide,
              back: necklineBack,
            })
          : undefined,
      subdivide: suitSubdivide,
      boundarySmooth: suitBoundarySmooth,
    });
    const group = new THREE.Group();
    const ns = normalScaleOverride ?? suitPreset.normalScale;
    const material = new THREE.MeshToonMaterial({
      color: new THREE.Color(colors.primary),
      gradientMap,
      vertexColors: true,
      normalMap: suitNormalTex,
      normalScale: new THREE.Vector2(ns, ns),
    });
    for (const sh of garment.shells) {
      if (panelsOn) {
        panelVertexColors(sh.geo, skeleton, plan);
      } else {
        // panels off: all-white vertex colours (material multiplies)
        const pos = sh.geo.getAttribute("position") as THREE.BufferAttribute;
        sh.geo.setAttribute(
          "color",
          new THREE.BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3),
        );
      }
      const copy = new THREE.SkinnedMesh(sh.geo, material);
      copy.name = "bodysuit-shell";
      copy.bind(skeleton, sh.bindMatrix);
      group.add(copy);
    }
    return { group };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, skeleton, colors.primary, gradientMap, suitNormalTex, suitPreset.normalScale, panelsOn, normalScaleOverride, necklineFront, necklineSide, necklineBack, suitSubdivide, suitBoundarySmooth]);

  const { seams, kneeShells, plates } = useMemo(() => {
    const pos = (boneName: string) => plan.pos(boneName);
    const spine02 = pos("spine_02") ?? new THREE.Vector3(0, 1.178, 0.004);
    const pelvis = pos("pelvis") ?? new THREE.Vector3(0, 0.949, -0.043);
    const spineMount = spine02.clone().add(new THREE.Vector3(0, -0.008, -0.004));
    const pelvisMount = pelvis.clone().add(new THREE.Vector3(0, 0.041, 0.043));
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };

    type Seam = {
      boneName: string;
      mount: THREE.Vector3;
      geo: THREE.BufferGeometry;
      kind: "ribbon" | "tube";
    };
    const seams: Seam[] = [];
    const addSeam = (
      boneName: string,
      mount: THREE.Vector3,
      targets: THREE.Vector3[],
      bones: Set<string>,
      tubeR = 0.0042,
    ) => {
      if (seamsMode === "none") return;
      if (seamsMode === "torso" && boneName !== "spine_02" && boneName !== "pelvis") return;
      // nextgen-2 T3: surface-projected ribbon trim strips first
      // (conforming, trim-sheet texture); sunk tube only as fallback.
      // Ribbon params `seamRibbon=0` (or seams=tubes) restore legacy.
      const ribbon = seamsMode === "tubes" ? null : seamRibbonGeometry(plan, bones, targets, {
        width: Math.max(0.009, tubeR * 2.4),
        surfaceLift: SUIT_INFLATION + 0.0012,
      });
      if (ribbon) {
        ribbon.translate(-mount.x, -mount.y, -mount.z);
        seams.push({ boneName, mount: mount.clone(), geo: ribbon, kind: "ribbon" });
        return;
      }
      const geo = seamCurveGeometry(
        plan,
        bones,
        targets,
        tubeR,
        SUIT_INFLATION + tubeR * 0.3,
      );
      if (geo) {
        geo.translate(-mount.x, -mount.y, -mount.z);
        seams.push({ boneName, mount: mount.clone(), geo, kind: "tube" });
      }
    };
    // limb panel seams: axis points pushed outward, projected to skin
    const limbSeg = (
      bone: string,
      child: string,
      dirs: THREE.Vector3[],
    ) => {
      const a = pos(bone);
      const b = pos(child);
      if (!a || !b) return;
      for (const dir of dirs) {
        const targets = [0.32, 0.5, 0.68, 0.85].map((t) =>
          a.clone().lerp(b, t).add(dir.clone().multiplyScalar(0.18)),
        );
        addSeam(bone, a, targets, new Set([bone]));
      }
    };
    const UP = new THREE.Vector3(0, 1, 0);
    const FRONT = new THREE.Vector3(0, 0, 1);
    const norm = (x: number, y: number, z: number) =>
      new THREE.Vector3(x, y, z).normalize();
    limbSeg("upperarm_r", "lowerarm_r", [UP]);
    limbSeg("upperarm_l", "lowerarm_l", [UP]);
    limbSeg("lowerarm_r", "hand_r", [UP]);
    limbSeg("lowerarm_l", "hand_l", [UP]);
    limbSeg("thigh_r", "calf_r", [norm(-0.45, 0, 1), norm(0.45, 0, 1)]);
    limbSeg("thigh_l", "calf_l", [norm(-0.45, 0, 1), norm(0.45, 0, 1)]);
    limbSeg("calf_r", "foot_r", [FRONT]);
    limbSeg("calf_l", "foot_l", [FRONT]);
    // torso side seams projected to the trunk surface
    for (const side of [-1, 1]) {
      // torso-only seam mode (smooth suits): end the side seam
      // above the belt line — the legacy lowest point spears out
      // beside the belt band as a dark spike (loop-8 torso read).
      const dys = seamsMode === "torso" ? [0.18, 0.06, -0.02, -0.1] : [0.18, 0.06, -0.12, -0.26];
      const targets = dys.map(
        (dy) => spineMount.clone().add(new THREE.Vector3(side * 0.26, dy, 0.02)),
      );
      addSeam(
        "spine_02",
        spineMount,
        targets,
        new Set(["spine_01", "spine_02", "spine_03", "pelvis"]),
        0.0048,
      );
    }
    // abs surface seams: centre groove + two break lines, projected
    addSeam(
      "pelvis",
      pelvisMount,
      [0.02, 0.09, 0.16, 0.23].map((dy) =>
        pelvisMount.clone().add(new THREE.Vector3(0, dy, 0.3)),
      ),
      new Set(["spine_01", "pelvis"]),
      0.004,
    );
    for (const dy of [0.085, 0.16, 0.235]) {
      addSeam(
        "pelvis",
        pelvisMount,
        [-0.055, -0.028, 0, 0.028, 0.055].map((dx) =>
          pelvisMount.clone().add(new THREE.Vector3(dx, dy, 0.3)),
        ),
        new Set(["spine_01", "pelvis"]),
        0.004,
      );
    }

    // knee pads: rimmed shells from the knee-region skin, layer rung 2
    const kneeR = pos("calf_r");
    const kneeL = pos("calf_l");
    const kneeShellGroup = new THREE.Group();
    if (kneesOn && kneeR && kneeL) {
      const garment = buildGarment(plan, {
        mask: (p, dom) => {
          if (!["calf_r", "thigh_r", "calf_l", "thigh_l"].includes(dom)) return 0;
          const sideR = dom.endsWith("_r");
          const knee = sideR ? kneeR : kneeL;
          const d = p.distanceTo(knee);
          let c = sstep(0.095, 0.068, d);
          c *= Math.min(1, Math.max(0, (p.z - (knee.z - 0.015)) / 0.035));
          return c;
        },
        offset: 0.006,
        layer: 2,
        smoothing: 4,
        edgeThreshold: 0.5,
        rimWidth: 0.15,
      });
      const kneeColor = colors.secondary;
      const mat = new THREE.MeshToonMaterial({
        color: kneeColor,
        gradientMap,
      });
      for (const sh of [...garment.shells, ...garment.rimShells]) {
        const m = new THREE.SkinnedMesh(sh.geo, mat);
        m.name = "knee-pad-shell";
        m.bind(skeleton, sh.bindMatrix);
        kneeShellGroup.add(m);
      }
    }
    // ---- armor plates (suit-armored): pec lobes, segmented abs
    // chevrons, shoulder pauldrons — all body-derived shells on
    // layer rung 2, read against the suit by the contrast rule. ----
    const plateGroup = new THREE.Group();
    if (armorOn) {
      const spine03p = pos("spine_03") ?? new THREE.Vector3(0, 1.311, 0.007);
      const pelvisP = pos("pelvis") ?? new THREE.Vector3(0, 0.949, -0.043);
      // Plates are same-family armor: raw secondary (no contrast
      // bump — they read by geometry/groove shadow, not hue jump;
      // loop2 grey-on-black shards were the bumped color).
      const armorPreset = materialPreset(
        (def?.params?.armorMaterial as MaterialPresetId | undefined) ?? "carbon",
      );
      const plateMat = new THREE.MeshToonMaterial({
        color: colors.secondary,
        gradientMap,
        normalMap: dataTextureFromPixels(
          presetNormalData(armorPreset.id, 256, 99),
          { anisotropy: maxAniso, repeat: 14 },
        ),
        normalScale: new THREE.Vector2(armorPreset.normalScale, armorPreset.normalScale),
      });
      const addPlates = (spec: Parameters<typeof buildGarment>[1]) => {
        const g = buildGarment(plan, spec);
        for (const sh of [...g.shells, ...g.rimShells]) {
          const m = new THREE.SkinnedMesh(sh.geo, plateMat);
          m.name = "armor-plate-shell";
          m.bind(skeleton, sh.bindMatrix);
          plateGroup.add(m);
        }
      };
      // chest plate: surface-band mask (ellipsoids fragment on the
      // curved torso, loop2) — a band across spine_03 front with
      // side ramps + centre groove, straight lower edge.
      addPlates({
        mask: (p, dom) => {
          if (dom !== "spine_03") return 0;
          const dy = p.y - spine03p.y;
          let c =
            sstep(-0.035, -0.005, dy) *
            sstep(0.135, 0.1, dy) *
            sstep(spine03p.z + 0.02, spine03p.z + 0.08, p.z) *
            sstep(0.195, 0.155, Math.abs(p.x));
          c *= sstep(0.007, 0.02, Math.abs(p.x));
          return c;
        },
        offset: 0.007,
        layer: 2,
        smoothing: 4,
        edgeThreshold: 0.42,
        rimWidth: 0.1,
      });
      // segmented abs plates: three front rows split by groove gaps
      // + centre groove + chevron (V) bottom edges, over
      // pelvis/spine_01/spine_02 front. No rim shells (they filled
      // the grooves shut in loop1).
      addPlates({
        mask: (p, dom) => {
          if (!["pelvis", "spine_01", "spine_02"].includes(dom)) return 0;
          if (p.z < pelvisP.z + 0.05) return 0;
          const relY = p.y - pelvisP.y;
          const rows: [number, number][] = [
            [0.05, 0.14],
            [0.16, 0.24],
            [0.26, 0.33],
          ];
          let c = 0;
          for (const [a, b] of rows) {
            const chevBottom = a + Math.abs(p.x) * 0.18;
            const row =
              sstep(chevBottom - 0.01, chevBottom + 0.014, relY) *
              sstep(b + 0.01, b - 0.012, relY);
            c = Math.max(c, row);
          }
          c *= sstep(0.008, 0.026, Math.abs(p.x));
          c *= sstep(0.19, 0.13, Math.abs(p.x));
          return c;
        },
        offset: 0.007,
        layer: 2,
        smoothing: 3,
        edgeThreshold: 0.42,
      });
      // shoulder pauldrons: caps around each upperarm joint
      for (const side of ["l", "r"] as const) {
        const joint = pos(`upperarm_${side}`);
        if (!joint) continue;
        addPlates({
          mask: (p, dom) => {
            if (dom !== `upperarm_${side}` && dom !== `clavicle_${side}`) return 0;
            const d = p.distanceTo(joint.clone().add(new THREE.Vector3(side === "l" ? 0.015 : -0.015, 0.01, 0)));
            let c = sstep(0.105, 0.07, d);
            c *= Math.min(1, Math.max(0, (p.y - (joint.y - 0.075)) / 0.04));
            return c;
          },
          offset: 0.007,
          layer: 2,
          smoothing: 3,
          edgeThreshold: 0.42,
          rimWidth: 0.14,
        });
      }
    }
    return { seams, kneeShells: kneeShellGroup, plates: plateGroup };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restInv, plan, skeleton, colors.secondary, gradientMap, armorOn, kneesOn, seamsMode]);

  // Adjacent-layer contrast rule (Phase C.6): seams/knee pads read
  // against the suit primary; unchanged when already contrasting.
  const seamColor = useMemo(
    () => ensureContrast(colors.secondary, colors.primary),
    [colors.secondary, colors.primary],
  );
  const seamMat = (kind: "ribbon" | "tube") =>
    kind === "ribbon" ? (
      <meshToonMaterial
        color={seamColor}
        gradientMap={gradientMap}
        map={trimTex.albedo}
        normalMap={trimTex.normal}
        normalScale={new THREE.Vector2(0.7, 0.7)}
        transparent
        side={THREE.DoubleSide}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
      />
    ) : (
      <meshToonMaterial color={seamColor} gradientMap={gradientMap} />
    );

  return (
    <group>
      <primitive object={model.group} />
      <primitive object={kneeShells} />
      <primitive object={plates} />
      {seams.map((seam, i) => (
        <BoneMount
          key={i}
          skeleton={skeleton}
          restInv={restInv}
          boneName={seam.boneName}
          px={seam.mount.x}
          py={seam.mount.y}
          pz={seam.mount.z}
        >
          <mesh geometry={seam.geo}>{seamMat(seam.kind)}</mesh>
        </BoneMount>
      ))}
    </group>
  );
}

/**
 * CharacterModel — base body + every worn piece, bound to the shared rig.
 * Collects worn GLB urls (deduped across slots).
 */
/** Part-studio mode (nextgen-2 T2): isolated part renders, ghost
 * mannequin seating, and flat 2D emblem verification. Driven by the
 * /render route (?part=&ghost=&flat=) + CLI --part/--ghost/--flat. */
export interface StudioMode {
  part?: string | null;
  ghost?: boolean;
  flat?: boolean;
}

export default function CharacterModel({
  character,
  onReady,
  onPosedHands,
  studio,
}: {
  character: CharacterState;
  studio?: StudioMode;
  /** Fires after mount with every worn piece loaded (Suspense guarantees
   * this subtree only commits once all GLBs resolve). */
  onReady?: () => void;
  /** Posed hand world positions (for the hand-closeup camera rig). */
  onPosedHands?: (hands: {
    right: [number, number, number];
    left: [number, number, number];
  }) => void;
}) {
  const gradientMap = useMemo(makeGradientMap, []);
  const { scene } = useGLTF(BASES[character.baseId].url);
  const studioPart = studio?.part ?? null;
  const studioGhost = !!studio?.ghost;
  const studioFlat = !!studio?.flat;
  const studioRest = studioGhost;

  const { baseModel, skeleton, restInv, gripMounts } = useMemo(() => {
    const cloned = skeletonClone(scene);
    toonSwap(cloned, gradientMap);
    // Part studio (T2): ghost = translucent clay body in REST pose;
    // isolated/flat = body meshes hidden (bones stay for skinning).
    if (studioGhost) {
      cloned.traverse((obj: THREE.Object3D) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const tm = m as THREE.MeshToonMaterial;
          tm.transparent = true;
          tm.opacity = 0.15;
          tm.depthWrite = false;
        }
        mesh.renderOrder = 1;
      });
    } else if (studioPart || studioFlat) {
      cloned.traverse((obj: THREE.Object3D) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) mesh.visible = false;
      });
    }
    // Round-3 brows (opt-in): tint the rig's own Eyebrows mesh —
    // both bases carry it white/untextured (probe loops 3-5), and
    // shell-band coverage capped ~55% (loop-5 redesign). Heroes
    // without a `brows` face entry render byte-identical.
    if (
      character.face.brows &&
      pieceById(character.face.brows.recipeId)?.kind === "brows"
    ) {
      tintNamedMesh(
        cloned,
        "Eyebrows",
        entryPalette(character, character.face.brows).primary,
      );
    }
    const skel = findSkeleton(cloned);
    const inv: RestInverses = new Map();
    let solved: TargetSolveResult | null = null;
    if (skel) {
      cloned.updateMatrixWorld(true);
      for (const bone of skel.bones) {
        inv.set(bone.name, bone.matrixWorld.clone().invert());
      }
      // Phase D target solver when pose.targets present; legacy
      // Euler/FK path otherwise (identical renders for old states).
      let restPos: Map<string, THREE.Vector3>;
      if (character.pose?.targets && !studioRest) {
        const planTmp = buildMeasurementPlan(
          skel,
          inv,
          shellSourcesFrom(scene, skel),
        );
        let ikMesh: THREE.SkinnedMesh | null = null;
        cloned.traverse((obj: THREE.Object3D) => {
          const m = obj as THREE.SkinnedMesh;
          if (!ikMesh && m.isSkinnedMesh && m.skeleton === skel) ikMesh = m;
        });
        const mountForSlot = (slot: "prop" | "propLeft") => {
          const entry = character.garments.find(
            (g) => pieceById(g.recipeId)?.slot === slot,
          );
          const def = entry ? pieceById(entry.recipeId) : undefined;
          const params = { ...def?.params, ...entry?.params };
          return {
            eulerDeg: [
              Number(params.mountRx ?? 0),
              Number(params.mountRy ?? 0),
              Number(params.mountRz ?? 0),
            ] as [number, number, number],
          };
        };
        if (ikMesh) {
          solved = solveTargetsPose(
            cloned,
            ikMesh,
            skel,
            planTmp,
            character.pose.targets,
            character.pose.grips,
            { right: mountForSlot("prop"), left: mountForSlot("propLeft") },
          );
        }
        restPos = solved?.restPos ?? new Map();
      } else {
        // FK pose solver (round-1 loop 1 root-cause fix): see
        // @/foundry/pose applyFKPose — extracted verbatim in Phase B so
        // the golden Node tests exercise the real solver. Process the
        // UNION of bones across every skeleton in the clone
        // (parents-first via recursion on bone objects, order-proof).
        const poseMap = studioRest ? {} : resolvePose(character.pose);
        const allBones = collectSkeletonBones(cloned);
        restPos = applyFKPose(allBones, poseMap).restPos;
      }
      // ?debugPose=1 diagnostics: rest/posed world positions + posed
      // world quats per named bone — the browser-verified pose contract.
      if (
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).has("debugPose")
      ) {
        cloned.updateMatrixWorld(true);
        const posed: Record<string, unknown> = {};
        for (const bone of skel.bones) {
          const p = bone.getWorldPosition(new THREE.Vector3());
          const q = bone.getWorldQuaternion(new THREE.Quaternion());
          posed[bone.name] = {
            pos: [p.x, p.y, p.z].map((n) => +n.toFixed(3)),
            quat: [q.x, q.y, q.z, q.w].map((n) => +n.toFixed(4)),
          };
        }
        (window as unknown as Record<string, unknown>).__foundryPoseDebug = {
          rest: Object.fromEntries(
            [...restPos.entries()].map(([k, v]) => [
              k,
              [v.x, v.y, v.z].map((n) => +n.toFixed(3)),
            ]),
          ),
          posed,
          ...(solved
            ? {
                residuals: solved.residuals,
                gripMounts: {
                  right: solved.grips.right?.mountEulerDeg,
                  left: solved.grips.left?.mountEulerDeg,
                },
              }
            : {}),
        };
      }
    }
    const gripMounts: MountCommon["gripMounts"] = solved
      ? {
          right: solved.grips.right?.mountEulerDeg,
          left: solved.grips.left?.mountEulerDeg,
        }
      : undefined;
    return { baseModel: cloned, skeleton: skel, restInv: inv, gripMounts };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, gradientMap, character, studioGhost, studioPart, studioFlat, studioRest]);

  useEffect(() => {
    onReady?.();
    if (onPosedHands && skeleton) {
      baseModel.updateMatrixWorld(true);
      const pos = (name: string): [number, number, number] => {
        const b = skeleton.getBoneByName(name);
        if (!b) return [0, 0, 0];
        const p = b.getWorldPosition(new THREE.Vector3());
        return [p.x, p.y, p.z];
      };
      onPosedHands({ right: pos("hand_r"), left: pos("hand_l") });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character]);

  // v2 (Phase E): worn GLBs come from garments + face entries alike.
  const wornGlbUrls = useMemo(() => {
    const seen = new Set<string>();
    const out: { url: string; tint: string; key: string }[] = [];
    const entries = [
      ...character.garments,
      ...(character.face.hair ? [character.face.hair] : []),
      ...(character.face.brows ? [character.face.brows] : []),
      ...character.face.marks,
    ];
    for (const entry of entries) {
      if (studioPart && entry.recipeId !== studioPart) continue;
      const def = pieceById(entry.recipeId);
      if (!def || (def.kind !== "glb" && def.kind !== "glb-group")) continue;
      if (def.gender !== "any") {
        const want = character.baseId === "superhero-female" ? "female" : "male";
        if (def.gender !== want) continue;
      }
      for (const url of def.urls ?? []) {
        if (seen.has(url)) continue;
        seen.add(url);
        out.push({ url, tint: entryPalette(character, entry).primary, key: url });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character, studioPart]);

  // MeasurementPlan (Phase B): one shared plan threaded through every
  // mount — mounts read plan.pos / plan.headScale / plan.shoulderWidth,
  // never re-measure the skeleton ad hoc.
  const plan: MeasurementPlan = useMemo(() => {
    if (!skeleton) return emptyMeasurementPlan();
    return buildMeasurementPlan(
      skeleton,
      restInv,
      shellSourcesFrom(scene, skeleton),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, skeleton, restInv]);

  const mountProps: MountCommon = {
    skeleton: skeleton as THREE.Skeleton,
    restInv,
    plan,
    gripMounts,
  };

  const studioDiscGeo = useMemo(() => stageDiscGeometry(1.1, 48), []);
  useEffect(() => {
    if (!studioPart && !studioGhost && !studioFlat) return;
    const w = window as unknown as Record<string, unknown>;
    w.__foundryStudio = {
      part: studioPart,
      ghost: studioGhost,
      flat: studioFlat,
      decalProbes: w.__foundryDecalProbes ?? [],
      hairProbe: w.__foundryHairProbe ?? null,
    };
  }, [studioPart, studioGhost, studioFlat, character]);
  return (
    <group>
      <primitive object={baseModel} />
      {(studioPart || studioFlat) && !studioGhost ? (
        <mesh geometry={studioDiscGeo} position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshToonMaterial color="#3a3348" gradientMap={gradientMap} />
        </mesh>
      ) : null}
      {studioFlat && studioPart ? (
        <StudioFlatEmblem character={character} part={studioPart} />
      ) : null}
      {skeleton
        ? wornGlbUrls.map((w) => (
            <GlbPiece
              key={w.key}
              url={w.url}
              skeleton={skeleton}
              tint={w.tint}
              gradientMap={gradientMap}
            />
          ))
        : null}
      {skeleton && !studioFlat
        ? character.garments.map((entry, gi) => {
            if (studioPart && entry.recipeId !== studioPart) return null;
            const def = pieceById(entry.recipeId);
            if (!def) return null;
            const effDef = {
              ...def,
              params: { ...def.params, ...entry.params },
            };
            const colors = entryPalette(character, entry);
            const key = `g${gi}-${entry.recipeId}`;
            switch (def.kind) {
              case "cape":
                return (
                  <ProceduralCape
                    key={key}
                    def={effDef}
                    baseScene={scene}
                    colors={colors}
                    gradientMap={gradientMap}
                    {...mountProps}
                  />
                );
              case "belt":
                return (
                  <ProceduralBelt
                    key={key}
                    def={effDef}
                    baseScene={scene}
                    colors={colors}
                    gradientMap={gradientMap}
                    {...mountProps}
                  />
                );
              case "emblem":
                return (
                  <ProceduralEmblem
                    key={key}
                    def={effDef}
                    colors={colors}
                    gradientMap={gradientMap}
                    {...mountProps}
                  />
                );
              case "device":
                return (
                  <ProceduralDevice
                    key={key}
                    baseScene={scene}
                    colors={colors}
                    {...mountProps}
                  />
                );
              case "prop":
                return (
                  <ProceduralProp
                    key={key}
                    def={effDef}
                    baseScene={scene}
                    colors={colors}
                    {...mountProps}
                  />
                );
              case "bodysuit":
                return (
                  <BodysuitPiece
                    key={key}
                    def={effDef}
                    baseScene={scene}
                    colors={colors}
                    gradientMap={gradientMap}
                    {...mountProps}
                  />
                );
              case "cowl":
                return (
                  <ProceduralCowl
                    key={key}
                    def={effDef}
                    colors={colors}
                    gradientMap={gradientMap}
                    {...mountProps}
                  />
                );
              case "gauntlet":
                return (
                  <ProceduralGauntlet
                    key={key}
                    def={effDef}
                    colors={colors}
                    gradientMap={gradientMap}
                    {...mountProps}
                  />
                );
              case "boot":
                return (
                  <ProceduralBoot
                    key={key}
                    def={effDef}
                    colors={colors}
                    gradientMap={gradientMap}
                    {...mountProps}
                  />
                );
              case "shorts":
                return (
                  <ProceduralTrunks
                    key={key}
                    def={effDef}
                    colors={colors}
                    gradientMap={gradientMap}
                    {...mountProps}
                  />
                );
              case "forecurl":
                return (
                  <ProceduralForecurl
                    key={key}
                    def={effDef}
                    colors={colors}
                    gradientMap={gradientMap}
                    {...mountProps}
                  />
                );
              default:
                return null;
            }
          })
        : null}
      {skeleton && !studioFlat && character.face.beard && (!studioPart || character.face.beard.recipeId === studioPart)
        ? (() => {
            const entry = character.face.beard;
            const def = pieceById(entry.recipeId);
            if (!def) return null;
            return (
              <ProceduralBeard
                key="face-beard"
                def={{ ...def, params: { ...def.params, ...entry.params } }}
                baseScene={scene}
                colors={entryPalette(character, entry)}
                gradientMap={gradientMap}
                {...mountProps}
              />
            );
          })()
        : null}
      {skeleton && !studioFlat && character.face.hair && (!studioPart || character.face.hair.recipeId === studioPart)
        ? (() => {
            const entry = character.face.hair;
            const def = pieceById(entry.recipeId);
            if (!def || def.kind !== "hairmass") return null;
            return (
              <ProceduralHairMass
                key="face-hair-mass"
                def={{ ...def, params: { ...def.params, ...entry.params } }}
                colors={entryPalette(character, entry)}
                gradientMap={gradientMap}
                {...mountProps}
              />
            );
          })()
        : null}
      {skeleton && !studioFlat
        ? character.face.marks.map((entry, mi) => {
            if (studioPart && entry.recipeId !== studioPart) return null;
            const def = pieceById(entry.recipeId);
            if (!def) return null;
            const effDef = { ...def, params: { ...def.params, ...entry.params } };
            if (def.kind === "forecurl") {
              return (
                <ProceduralForecurl
                  key={`mark-${mi}-${entry.recipeId}`}
                  def={effDef}
                  colors={entryPalette(character, entry)}
                  gradientMap={gradientMap}
                  {...mountProps}
                />
              );
            }
            return (
              <ProceduralEmblem
                key={`mark-${mi}-${entry.recipeId}`}
                def={effDef}
                colors={entryPalette(character, entry)}
                gradientMap={gradientMap}
                {...mountProps}
              />
            );
          })
        : null}
    </group>
  );
}
