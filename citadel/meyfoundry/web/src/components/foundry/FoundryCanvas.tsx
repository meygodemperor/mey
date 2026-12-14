"use client";

import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { useGLTF } from "@react-three/drei/core/Gltf";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  ANGLE_POSITIONS,
  ANGLE_TARGET,
  type AngleName,
} from "@/lib/angles";
import {
  BASES,
  DEFAULT_CHARACTER,
  type CharacterState,
} from "@/lib/character-types";
import CharacterModel from "./CharacterModel";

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

/** PNG + GLB export bridges, driven by window events from the panel. */
function ExportBridge({
  groupRef,
}: {
  groupRef: RefObject<THREE.Group | null>;
}) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    const onPng = () => {
      gl.render(scene, camera);
      const href = gl.domElement.toDataURL("image/png");
      (window as unknown as Record<string, unknown>).__foundryExport = {
        kind: "png",
        approxBytes: Math.round((href.length * 3) / 4),
      };
      const a = document.createElement("a");
      a.href = href;
      a.download = "meyfoundry-hero.png";
      a.click();
    };
    const onGlb = async () => {
      const group = groupRef.current;
      if (!group) return;
      const { GLTFExporter } = await import(
        "three/examples/jsm/exporters/GLTFExporter.js"
      );
      const exporter = new GLTFExporter();
      const out = await exporter.parseAsync(group, {
        binary: true,
        onlyVisible: true,
      });
      const blob =
        out instanceof ArrayBuffer
          ? new Blob([out], { type: "model/gltf-binary" })
          : new Blob([JSON.stringify(out)], { type: "model/gltf+json" });
      (window as unknown as Record<string, unknown>).__foundryExport = {
        kind: "glb",
        bytes: blob.size,
        type: blob.type,
      };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "meyfoundry-hero.glb";
      a.click();
      URL.revokeObjectURL(a.href);
    };
    window.addEventListener("foundry:export-png", onPng);
    window.addEventListener("foundry:export-glb", onGlb);
    return () => {
      window.removeEventListener("foundry:export-png", onPng);
      window.removeEventListener("foundry:export-glb", onGlb);
    };
  }, [gl, scene, camera, groupRef]);

  return null;
}

export interface FoundryCanvasProps {
  character?: CharacterState;
  /** "orbit" = interactive viewport; "fixed" = deterministic render. */
  mode?: "orbit" | "fixed";
  angle?: AngleName;
  /** Label reported to the harness in __foundryReady. */
  characterLabel?: string;
  /** Solid backdrop for renders; transparent (pack mesh shows) otherwise. */
  background?: string;
}

export default function FoundryCanvas({
  character = DEFAULT_CHARACTER,
  mode = "orbit",
  angle = "three-quarter",
  characterLabel = "stock-hero",
  background,
}: FoundryCanvasProps) {
  const groupRef = useRef<THREE.Group>(null);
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
      <group ref={groupRef}>
        <Suspense fallback={null}>
          <CharacterModel character={character} />
        </Suspense>
      </group>
      <ExportBridge groupRef={groupRef} />
      {mode === "fixed" ? (
        <>
          <FixedRig angle={angle} />
          <ReadySignal character={characterLabel} angle={angle} />
        </>
      ) : (
        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={1.6}
          maxDistance={7}
          target={ANGLE_TARGET}
        />
      )}
    </Canvas>
  );
}

for (const def of Object.values(BASES)) {
  useGLTF.preload(def.url);
}
