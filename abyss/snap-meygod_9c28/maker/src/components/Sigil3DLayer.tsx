/** Live 3D sigil layer — own R3F canvas per layer (mirrors SigilCanvas but
 * with preserveDrawingBuffer so export can grab frames). The wrapper div is
 * sized/positioned from the layer box; a transparent Konva proxy rect owns
 * selection + drag + transform. */
import { useEffect } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { SigilScene, cameraFitZ, type SigilSceneProps } from "@meygod/core/three";
import { registerLayerCanvas, unregisterLayerCanvas } from "../lib/glRegistry";
import type { MakerLayer } from "../lib/project";

type Sigil3DLayer = Extract<MakerLayer, { kind: "sigil3d" }>;

const CAMERA_FOV = 36;
const BASE_ZOOM = 1.58;

export function Sigil3DView({ layer, fit }: { layer: Sigil3DLayer; fit: number }) {
  const w = layer.size * fit;
  const h = layer.size * fit;
  const scene: Omit<SigilSceneProps, "onLive"> = {
    interactive: false,
    spinSpeed: layer.spinSpeed,
    tilt: layer.tilt,
    zoom: layer.zoom,
    calm: layer.calm,
  };
  const cameraZ = cameraFitZ(CAMERA_FOV) * (layer.tilt ? 1.06 : 1) * BASE_ZOOM * layer.zoom;

  useEffect(() => () => unregisterLayerCanvas(layer.id), [layer.id]);

  return (
    <div
      className="pointer-events-none absolute"
      style={{
        left: layer.position.x * fit,
        top: layer.position.y * fit,
        width: w,
        height: h,
        opacity: layer.visible ? layer.opacity : 0,
        transform: `rotate(${layer.rotation}deg)`,
      }}
    >
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, cameraZ], fov: CAMERA_FOV }}
        onCreated={({ gl, camera }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.0;
          camera.position.set(0, 0, cameraZ);
          camera.updateProjectionMatrix();
          registerLayerCanvas(layer.id, gl.domElement);
        }}
      >
        <SigilScene {...scene} />
      </Canvas>
    </div>
  );
}
