"use client";

import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { useGLTF } from "@react-three/drei/core/Gltf";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import {
  ANGLE_POSITIONS,
  ANGLE_TARGET,
  ANGLE_TARGETS,
  handCloseupRig,
  type AngleName,
} from "@/lib/angles";
import {
  BASES,
  DEFAULT_CHARACTER,
  type CharacterState,
} from "@/lib/character-types";
import CharacterModel, { type StudioMode } from "./CharacterModel";

/** Fixed camera for deterministic renders: pose the camera, look at target.
 * `handRig` (posed-hand close-up) overrides the fixed rig once the
 * model reports its posed hand position. */
function FixedRig({
  angle,
  handRig,
}: {
  angle: AngleName;
  handRig?: { position: [number, number, number]; target: [number, number, number] } | null;
}) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const handRigRef = useRef(handRig);
  handRigRef.current = handRig;
  const applyRig = (a: AngleName, rig: typeof handRig) => {
    if (a === "hand-closeup" && rig) {
      camera.position.set(...rig.position);
      camera.lookAt(...rig.target);
    } else {
      const [x, y, z] = ANGLE_POSITIONS[a];
      camera.position.set(x, y, z);
      camera.lookAt(...(ANGLE_TARGETS[a] ?? ANGLE_TARGET));
    }
    camera.updateProjectionMatrix();
    // Demand frameloop (fixed mode): an imperative camera move must
    // explicitly request the frame the harness is about to capture.
    invalidate();
  };
  useEffect(() => {
    applyRig(angle, handRig);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [angle, camera, handRig, invalidate]);
  // Warm angle switch (SYSTEM-FIXES F2): renderd switches angles
  // IMPERATIVELY here — zero React commit (a commit of this tree cost
  // ~12s under load: CharacterModel re-render + R3F diff, measured).
  // Re-fires the ready signal with the same sequencing as ReadySignal.
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__foundrySetAngle = async (a: AngleName, characterLabel: string) => {
      applyRig(a, handRigRef.current);
      try {
        await document.fonts?.ready;
      } catch {
        /* fonts are decorative here */
      }
      invalidate();
      await new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r())),
      );
      await new Promise((r) => setTimeout(r, 200));
      w.__foundryReady = { character: characterLabel, angle: a, ts: Date.now() };
    };
    return () => {
      delete w.__foundrySetAngle;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, invalidate]);
  return null;
}

/** Signals the capture harness once the fixed render is actually on screen:
 * fires only after CharacterModel reports every piece mounted. */
function ReadySignal({
  character,
  angle,
  readyPings,
  readyNonce = 0,
}: {
  character: string;
  angle: AngleName;
  readyPings: number;
  /** Warm-mode re-snapshot counter (renderd): bumped per snapshot so a
   * same-character/same-angle capture re-fires ready instead of
   * leaving the harness waiting on a signal that never comes. */
  readyNonce?: number;
}) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (readyPings === 0) return;
    let cancelled = false;
    const __t0 = performance.now();
    const __win = window as unknown as Record<string, unknown>;
    const __m = (__win.__foundryReadyTimings as Record<string, number> | undefined) ?? undefined;
    if (__m) __m.effectStartAbs = Math.round(__t0);
    (async () => {
      try {
        await document.fonts?.ready;
      } catch {
        /* fonts are decorative here */
      }
      if (__m) __m.afterFontsMs = Math.round(performance.now() - __t0);
      // Demand frameloop: force the frame(s) the screenshot will read
      // (camera move + any just-committed rebuild), then let the
      // double-rAF below observe the presented frame.
      invalidate();
      invalidate();
      await new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r())),
      );
      await new Promise((r) => setTimeout(r, 200));
      if (cancelled) return;
      if (__m) __m.readySetAbs = Math.round(performance.now());
      (window as unknown as Record<string, unknown>).__foundryReady = {
        character,
        angle,
        ts: Date.now(),
      };
    })();
    return () => {
      cancelled = true;
    };
    // readyNonce: warm re-snapshot without character/angle change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character, angle, readyPings, readyNonce, invalidate]);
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
  /** Part-studio mode (T2): isolated/ghost/flat part verification. */
  studio?: StudioMode;
  /** Warm-mode snapshot counter; see ReadySignal. */
  readyNonce?: number;
}

/** Evidence hook for the capture harness: exposes the live scene so
 * tooling can read decal probes / mesh bounds without pixel guessing. */
function SceneHook() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    (window as unknown as Record<string, unknown>).__foundryScene = scene;
  }, [scene]);
  return null;
}

export default function FoundryCanvas({
  character = DEFAULT_CHARACTER,
  mode = "orbit",
  angle = "three-quarter",
  characterLabel = "stock-hero",
  background,
  studio,
  readyNonce = 0,
}: FoundryCanvasProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [readyPings, setReadyPings] = useState(0);
  const [handRig, setHandRig] = useState<{
    position: [number, number, number];
    target: [number, number, number];
  } | null>(null);
  const starting = ANGLE_POSITIONS[angle];
  return (
    <Canvas
      onCreated={(state) => {
        state.gl.localClippingEnabled = true;
      }}
      // Fixed (capture) mode renders ON DEMAND only (SYSTEM-FIXES F2):
      // the warm daemon page must not spin a software rasterizer at
      // 100% CPU between snapshots. FixedRig/ReadySignal invalidate.
      frameloop={mode === "fixed" ? "demand" : "always"}
      dpr={mode === "fixed" ? [1, 1] : [1, 2]}
      camera={{ position: starting, fov: 35, near: 0.1, far: 30 }}
      gl={{ antialias: true, preserveDrawingBuffer: false, alpha: !background }}
      style={{ width: "100%", height: "100%", display: "block" }}
    >
      <SceneHook />
      {background ? <color attach="background" args={[background]} /> : null}
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 4]} intensity={2.1} />
      <directionalLight position={[-4, 3, -4]} intensity={0.7} />
      <group ref={groupRef}>
        <Suspense fallback={null}>
          <CharacterModel
            character={character}
            studio={studio}
            onReady={() => setReadyPings((n) => n + 1)}
            onPosedHands={(hands) => setHandRig(handCloseupRig(hands.right))}
          />
        </Suspense>
      </group>
      <ExportBridge groupRef={groupRef} />
      {mode === "fixed" ? (
        <>
          <FixedRig angle={angle} handRig={handRig} />
          <ReadySignal
            character={characterLabel}
            angle={angle}
            readyPings={readyPings}
            readyNonce={readyNonce}
          />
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
