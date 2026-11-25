"use client";

import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import SigilScene from "./SigilScene";
import { cameraFitZ } from "@/lib/vigil-layout";

const CAMERA_FOV = 36;

export default function SigilCanvas({ onLive }: { onLive: () => void }) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      }}
      camera={{ position: [0, 0, cameraFitZ(CAMERA_FOV)], fov: CAMERA_FOV }}
      onCreated={({ gl, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        camera.position.set(0, 0, cameraFitZ(CAMERA_FOV));
        camera.updateProjectionMatrix();
      }}
    >
      <SigilScene onLive={onLive} />
    </Canvas>
  );
}
