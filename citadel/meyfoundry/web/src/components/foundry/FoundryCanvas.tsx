"use client";

import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { useGLTF } from "@react-three/drei/core/Gltf";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo } from "react";
import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  ANGLE_POSITIONS,
  ANGLE_TARGET,
  type AngleName,
} from "@/lib/angles";
import { BASES, type BaseId } from "@/lib/character-types";

/** 3-step toon ramp (nearest-filtered DataTexture). */
function makeGradientMap(): THREE.DataTexture {
  const data = new Uint8Array([90, 150, 210, 255]);
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function BaseBody({ baseId }: { baseId: BaseId }) {
  const { scene } = useGLTF(BASES[baseId].url);
  const gradientMap = useMemo(makeGradientMap, []);

  const model = useMemo(() => {
    const cloned = skeletonClone(scene);
    cloned.traverse((obj: THREE.Object3D) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const swap = (mat: THREE.Material): THREE.Material => {
          const std = mat as THREE.MeshStandardMaterial;
          return new THREE.MeshToonMaterial({
            map: std.map ?? null,
            color: std.color ? std.color.clone() : new THREE.Color("#ffffff"),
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
    return cloned;
  }, [scene, gradientMap]);

  return <primitive object={model} />;
}

/** Fixed camera for deterministic renders: pose the camera, look at target. */
function FixedRig({ angle }: { angle: AngleName }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const [x, y, z] = ANGLE_POSITIONS[angle];
    camera.position.set(x, y, z);
    camera.lookAt(...ANGLE_TARGET);
    camera.updateProjectionMatrix();
  }, [angle, camera]);
  return null;
}

/** Signals the capture harness once the fixed render is actually on screen. */
function ReadySignal({
  character,
  angle,
}: {
  character: string;
  angle: AngleName;
}) {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await document.fonts?.ready;
      } catch {
        /* fonts are decorative here */
      }
      await new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r())),
      );
      await new Promise((r) => setTimeout(r, 200));
      if (cancelled) return;
      (window as unknown as Record<string, unknown>).__foundryReady = {
        character,
        angle,
        ts: Date.now(),
      };
    })();
    return () => {
      cancelled = true;
    };
  }, [character, angle]);
  return null;
}

export interface FoundryCanvasProps {
  baseId: BaseId;
  /** "orbit" = interactive viewport; "fixed" = deterministic render. */
  mode?: "orbit" | "fixed";
  angle?: AngleName;
  character?: string;
  /** Solid backdrop for renders; transparent (pack mesh shows) otherwise. */
  background?: string;
}

export default function FoundryCanvas({
  baseId,
  mode = "orbit",
  angle = "three-quarter",
  character = "stock-hero",
  background,
}: FoundryCanvasProps) {
  const starting = ANGLE_POSITIONS[angle];
  return (
    <Canvas
      dpr={mode === "fixed" ? [1, 1] : [1, 2]}
      camera={{ position: starting, fov: 35, near: 0.1, far: 30 }}
      gl={{ antialias: true, preserveDrawingBuffer: false, alpha: !background }}
      style={{ width: "100%", height: "100%", display: "block" }}
    >
      {background ? <color attach="background" args={[background]} /> : null}
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 4]} intensity={2.1} />
      <directionalLight position={[-4, 3, -4]} intensity={0.7} />
      <Suspense fallback={null}>
        <BaseBody baseId={baseId} />
      </Suspense>
      {mode === "fixed" ? (
        <>
          <FixedRig angle={angle} />
          <ReadySignal character={character} angle={angle} />
        </>
      ) : (
        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={1.6}
          maxDistance={6}
          target={ANGLE_TARGET}
        />
      )}
    </Canvas>
  );
}

for (const def of Object.values(BASES)) {
  useGLTF.preload(def.url);
}
