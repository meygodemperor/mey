"use client";

import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Environment, Lightformer, Sparkles } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { buildSigilShapes, COIN_BEVEL_S, COIN_BEVEL_T, COIN_DEPTH, EYE_DEPTH } from "@/components/three/sigil-shapes";
import { SIGIL_BOUNDS, cameraFitZ } from "@/lib/vigil-layout";

const CAMERA_FOV = 36;

const coinOpts = {
  depth: COIN_DEPTH,
  bevelEnabled: true,
  bevelThickness: COIN_BEVEL_T,
  bevelSize: COIN_BEVEL_S,
  bevelSegments: 2,
  steps: 1,
};
const raisedOpts = { depth: EYE_DEPTH, bevelEnabled: false, steps: 1 };

function SigilModelStatic() {
  const shapes = useMemo(() => buildSigilShapes(), []);
  const starGeos = useMemo(() => shapes.star.map((s) => new THREE.ExtrudeGeometry(s, coinOpts).translate(0, 0, -COIN_DEPTH / 2)), [shapes.star]);
  const eyeGeo = useMemo(() => new THREE.ExtrudeGeometry(shapes.eye, raisedOpts).translate(0, 0, -EYE_DEPTH / 2), [shapes.eye]);
  const pupilGeo = useMemo(() => new THREE.ExtrudeGeometry(shapes.pupil, coinOpts).translate(0, 0, -COIN_DEPTH / 2), [shapes.pupil]);
  return (
    <group>
      {starGeos.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial color="#520808" emissive="#ff0606" emissiveIntensity={2.6} roughness={0.45} metalness={0.15} />
        </mesh>
      ))}
      <mesh geometry={eyeGeo}>
        <meshStandardMaterial color="#ffffff" emissive="#ff8f8f" emissiveIntensity={0.25} roughness={0.5} metalness={0.05} />
      </mesh>
      <mesh geometry={pupilGeo}>
        <meshStandardMaterial color="#050505" roughness={0.7} metalness={0.1} />
      </mesh>
    </group>
  );
}

function CameraZoom({ zoom }: { zoom: number }) {
  const { camera } = useThree();
  useEffect(() => {
    const z = cameraFitZ(CAMERA_FOV) / zoom;
    camera.position.set(0, 0, z);
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  }, [zoom, camera]);
  return null;
}

export default function SigilExportCanvas({
  rotX = 0,
  rotY = 0,
  zoom = 1,
  dpr = 1,
}: {
  rotX?: number;
  rotY?: number;
  zoom?: number;
  dpr?: number | [number, number];
}) {
  const camZ = cameraFitZ(CAMERA_FOV) / zoom;
  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, camZ], fov: CAMERA_FOV }}
      onCreated={({ gl, camera }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        camera.position.set(0, 0, camZ);
        camera.updateProjectionMatrix();
      }}
      style={{ width: "100%", height: "100%", background: "transparent", display: "block" }}
    >
      <CameraZoom zoom={zoom} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 6]} intensity={2.2} color="#ff3939" />
      <directionalLight position={[-4, -1, 3]} intensity={0.7} color="#ffffff" />
      <directionalLight position={[0, 3, -4]} intensity={1.6} color="#ff0606" />
      <group rotation={[rotX * (Math.PI / 180), rotY * (Math.PI / 180), 0]}>
        <SigilModelStatic />
      </group>
      <Sparkles count={45} scale={[SIGIL_BOUNDS.width * 1.06, SIGIL_BOUNDS.height * 1.06, 2]} size={2.2} speed={0} opacity={0.5} color="#ff0606" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2} color="#ff0606" position={[0, 0, 4]} scale={[8, 6]} />
        <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[-4, 2, 0]} scale={[6, 6]} />
        <Lightformer form="rect" intensity={1.2} color="#ff3939" position={[4, -2, 0]} scale={[6, 6]} />
      </Environment>
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.45} luminanceSmoothing={0.25} radius={0.55} />
      </EffectComposer>
    </Canvas>
  );
}
