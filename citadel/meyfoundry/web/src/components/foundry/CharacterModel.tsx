"use client";

import { useGLTF } from "@react-three/drei/core/Gltf";
import { useMemo } from "react";
import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  BASES,
  type CharacterState,
  type Colorway,
} from "@/lib/character-types";
import { pieceById, type PieceDef } from "@/lib/pieces";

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

function findSkeleton(root: THREE.Object3D): THREE.Skeleton | null {
  let found: THREE.Skeleton | null = null;
  root.traverse((obj: THREE.Object3D) => {
    if (!found && (obj as THREE.SkinnedMesh).isSkinnedMesh) {
      found = (obj as THREE.SkinnedMesh).skeleton;
    }
  });
  return found;
}

/** Rebind a piece's skinned meshes onto the BODY skeleton by bone name —
 * the standard shared-skeleton clothing pattern (same rest pose required). */
function bindToBodySkeleton(
  pieceRoot: THREE.Object3D,
  bodySkeleton: THREE.Skeleton,
) {
  const byName = new Map(bodySkeleton.bones.map((b) => [b.name, b]));
  pieceRoot.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.SkinnedMesh;
    if (mesh.isSkinnedMesh && mesh.skeleton) {
      const bones = mesh.skeleton.bones.map((b) => byName.get(b.name) ?? b);
      const rebound = new THREE.Skeleton(bones, mesh.skeleton.boneInverses);
      mesh.bind(rebound, mesh.bindMatrix);
    }
  });
}

function GlbPiece({
  url,
  skeleton,
  tint,
  gradientMap,
}: {
  url: string;
  skeleton: THREE.Skeleton;
  tint: string;
  gradientMap: THREE.DataTexture;
}) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const cloned = skeletonClone(scene);
    bindToBodySkeleton(cloned, skeleton);
    toonSwap(cloned, gradientMap, tint);
    return cloned;
  }, [scene, skeleton, tint, gradientMap]);
  return <primitive object={model} />;
}

/* ---- procedural pieces (root-space staging for the static T-pose;
 * bone-parenting arrives with animation) ---- */

function capeGeometry(length: number, topWidth: number, bottomWidth: number) {
  const rows = 14;
  const cols = 10;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const y = -v * length;
    const halfW = (topWidth + (bottomWidth - topWidth) * v) / 2;
    const z = -(0.02 + 0.3 * v * v);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols - 0.5;
      positions.push(u * 2 * halfW, y, z + Math.abs(u) * 0.04 * v);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = a + cols + 1;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function ProceduralCape({
  colors,
  def,
  gradientMap,
}: {
  colors: Colorway;
  def: PieceDef;
  gradientMap: THREE.DataTexture;
}) {
  const length = Number(def.params?.length ?? 1.05);
  const topWidth = Number(def.params?.topWidth ?? 0.42);
  const bottomWidth = Number(def.params?.bottomWidth ?? 0.62);
  const geo = useMemo(
    () => capeGeometry(length, topWidth, bottomWidth),
    [length, topWidth, bottomWidth],
  );
  return (
    <mesh geometry={geo} position={[0, 1.47, -0.175]}>
      <meshToonMaterial
        color={colors.primary}
        gradientMap={gradientMap}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function ProceduralBelt({
  colors,
  def,
  gradientMap,
}: {
  colors: Colorway;
  def: PieceDef;
  gradientMap: THREE.DataTexture;
}) {
  const band = Number(def.params?.band ?? 0.07);
  const hex = def.params?.buckle === "hex";
  return (
    <group position={[0, 0.99, 0]}>
      <mesh scale={[1.12, 1, 0.78]}>
        <cylinderGeometry args={[0.178, 0.188, band, 28, 1, true]} />
        <meshToonMaterial
          color={colors.primary}
          gradientMap={gradientMap}
          side={THREE.DoubleSide}
        />
      </mesh>
      {hex ? (
        <mesh position={[0, 0, 0.145]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.03, 6]} />
          <meshToonMaterial color={colors.secondary} gradientMap={gradientMap} />
        </mesh>
      ) : (
        <mesh position={[0, 0, 0.145]}>
          <boxGeometry args={[0.11, band * 1.3, 0.03]} />
          <meshToonMaterial color={colors.secondary} gradientMap={gradientMap} />
        </mesh>
      )}
    </group>
  );
}

const EMBLEM_PATHS: Record<string, string> = {
  star: "M32 2 L40 22 L62 24 L44 38 L50 60 L32 48 L14 60 L20 38 L2 24 L24 22 Z",
  bolt: "M38 2 L14 36 L30 36 L24 62 L52 26 L34 26 Z",
  sun: "M32 12 L32 2 M32 62 L32 52 M12 32 L2 32 M62 32 L52 32 M18 18 L11 11 M53 53 L46 46 M46 18 L53 11 M11 53 L18 46 M32 22 a10 10 0 1 0 0.001 0",
  diamond: "M32 2 L58 32 L32 62 L6 32 Z",
  eye: "M2 32 Q32 4 62 32 Q32 60 2 32 Z M32 20 a12 12 0 1 0 0.001 0",
};

function emblemTexture(shape: string, fill: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(4, 4);
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineWidth = 4;
  const path = new Path2D(EMBLEM_PATHS[shape] ?? EMBLEM_PATHS.star);
  ctx.fill(path, "evenodd");
  ctx.stroke(path);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function ProceduralEmblem({
  colors,
  def,
}: {
  colors: Colorway;
  def: PieceDef;
}) {
  const shape = String(def.params?.shape ?? "star");
  const tex = useMemo(() => emblemTexture(shape, colors.secondary), [shape, colors.secondary]);
  return (
    <mesh position={[0, 1.31, 0.195]} rotation={[-0.08, 0, 0]}>
      <planeGeometry args={[0.21, 0.21]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  );
}

/**
 * CharacterModel — base body + every worn piece, bound to the shared rig.
 * Collects worn GLB urls (deduped: a suit group already includes its arms
 * and boots, so a gloves/boots slot reusing the same file must not double).
 */
export default function CharacterModel({
  character,
}: {
  character: CharacterState;
}) {
  const gradientMap = useMemo(makeGradientMap, []);
  const { scene } = useGLTF(BASES[character.baseId].url);

  const { baseModel, skeleton } = useMemo(() => {
    const cloned = skeletonClone(scene);
    toonSwap(cloned, gradientMap);
    return { baseModel: cloned, skeleton: findSkeleton(cloned) };
  }, [scene, gradientMap]);

  const wornGlbUrls = useMemo(() => {
    const seen = new Set<string>();
    const out: { url: string; tint: string; key: string }[] = [];
    for (const piece of Object.values(character.slots)) {
      if (!piece) continue;
      const def = pieceById(piece.pieceId);
      if (!def || (def.kind !== "glb" && def.kind !== "glb-group")) continue;
      if (def.gender !== "any") {
        const want = character.baseId === "superhero-female" ? "female" : "male";
        if (def.gender !== want) continue;
      }
      for (const url of def.urls ?? []) {
        if (seen.has(url)) continue;
        seen.add(url);
        out.push({ url, tint: piece.colors.primary, key: url });
      }
    }
    return out;
  }, [character]);

  return (
    <group>
      <primitive object={baseModel} />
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
      {Object.values(character.slots).map((piece) => {
        if (!piece) return null;
        const def = pieceById(piece.pieceId);
        if (!def) return null;
        if (def.kind === "cape") {
          return (
            <ProceduralCape
              key={def.id}
              def={def}
              colors={piece.colors}
              gradientMap={gradientMap}
            />
          );
        }
        if (def.kind === "belt") {
          return (
            <ProceduralBelt
              key={def.id}
              def={def}
              colors={piece.colors}
              gradientMap={gradientMap}
            />
          );
        }
        if (def.kind === "emblem") {
          return (
            <ProceduralEmblem key={def.id} def={def} colors={piece.colors} />
          );
        }
        return null;
      })}
    </group>
  );
}
