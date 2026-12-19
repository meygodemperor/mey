"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { stageDiscGeometry } from "@/foundry/props";
import type { CharacterState } from "@/lib/character-types";
import CharacterModel from "./CharacterModel";

/**
 * Poster rig (Phase F) — presentation only, SEPARATE from /render:
 * 3-point lighting (warm key casting the ground shadow, cool fill,
 * rim from behind), AgX tone mapping, higher DPR. The raw
 * deterministic /render route is untouched and remains the only
 * scoring surface. Fixed camera; signals `__foundryReady` exactly
 * like the render harness once every piece is mounted.
 */
const POSTER_CAM: [number, number, number] = [2.35, 1.5, 3.55];
const POSTER_TARGET: [number, number, number] = [0, 0.9, 0];

function PosterRig() {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.position.set(...POSTER_CAM);
    camera.lookAt(...POSTER_TARGET);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}

function ReadySignal({ pings }: { pings: number }) {
  useEffect(() => {
    if (pings === 0) return;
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
        angle: "poster",
        ts: Date.now(),
      };
    })();
    return () => {
      cancelled = true;
    };
  }, [pings]);
  return null;
}

export default function PosterCanvas({
  character,
  characterLabel,
}: {
  character: CharacterState;
  characterLabel: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [pings, setPings] = useState(0);
  const discGeo = useMemo(() => stageDiscGeometry(3.4), []);

  const onPieceReady = () => {
    // CharacterModel mounts shadowless for the raw render path;
    // the poster re-enables casting locally (presentation only).
    groupRef.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.castShadow = true;
    });
    (window as unknown as Record<string, unknown>).__foundryPoster = {
      character: characterLabel,
      angle: "poster",
      toneMapping: "AgX",
      lights: ["key", "fill", "rim"],
      dpr: 2,
    };
    setPings((n) => n + 1);
  };

  return (
    <Canvas
      shadows="soft"
      dpr={[2, 2]}
      camera={{ position: POSTER_CAM, fov: 35, near: 0.1, far: 30 }}
      gl={{ antialias: true, preserveDrawingBuffer: false, alpha: true }}
      onCreated={(state) => {
        state.gl.toneMapping = THREE.AgXToneMapping;
        state.gl.toneMappingExposure = 1.12;
        state.gl.localClippingEnabled = true;
      }}
      style={{ width: "100%", height: "100%", display: "block" }}
    >
      {/* 3-point rig: key (shadow caster) / fill / rim */}
      <ambientLight intensity={0.32} />
      <directionalLight
        position={[3, 5, 4]}
        intensity={2.6}
        color="#ffe3c2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={4}
        shadow-camera-bottom={-1}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-4, 2, 2.5]} intensity={0.65} color="#bcd3ff" />
      <directionalLight position={[-1.5, 3, -4]} intensity={1.9} color="#ffd9a8" />
      {/* ground shadow catcher (transparent over the page backdrop) */}
      <mesh
        geometry={discGeo}
        rotation-x={-Math.PI / 2}
        position={[0, 0, 0]}
        receiveShadow
      >
        <shadowMaterial transparent opacity={0.42} />
      </mesh>
      <group ref={groupRef}>
        <Suspense fallback={null}>
          <CharacterModel character={character} onReady={onPieceReady} />
        </Suspense>
      </group>
      <PosterRig />
      <ReadySignal pings={pings} />
    </Canvas>
  );
}
