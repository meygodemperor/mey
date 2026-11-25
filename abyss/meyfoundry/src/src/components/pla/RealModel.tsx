"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, Sparkles } from "@react-three/drei";
import * as THREE from "three";

import { cosineRainbow } from "@/lib/rainbow";

export default function RealModel({
  url,
  color,
  sparkles = true,
}: {
  url: string;
  color: string;
  sparkles?: boolean;
}) {
  const { scene } = useGLTF(url);
  const ref = useRef<THREE.Group>(null);
  const cloned = scene.clone(true);

  // recolor all meshes to neon PLA (keep roughness) + animated rainbow emissive
  useEffect(() => {
    const c = new THREE.Color(color);
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if ((mesh as THREE.Mesh).isMesh && (mesh.material as THREE.Material)) {
        const mat = (mesh.material as THREE.MeshStandardMaterial);
        // clone material to avoid sharing
        const newMat = (mat.clone() as THREE.MeshPhysicalMaterial) as THREE.MeshStandardMaterial & THREE.MeshPhysicalMaterial;
        // if original is not physical, create physical
        if (!("clearcoat" in newMat)) {
          const pm = new THREE.MeshPhysicalMaterial({
            color: c,
            roughness: 0.52,
            metalness: 0,
            clearcoat: 0.22,
            clearcoatRoughness: 0.4,
            envMapIntensity: 0.9,
          });
          mesh.material = pm;
        } else {
          (newMat as THREE.MeshPhysicalMaterial).color = c;
          (newMat as THREE.MeshPhysicalMaterial).roughness = 0.48;
          (newMat as THREE.MeshPhysicalMaterial).metalness = 0;
          (newMat as THREE.MeshPhysicalMaterial).clearcoat = 0.22;
          (mesh as THREE.Mesh).material = newMat;
        }
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }, [cloned, color]);

  const timeRef = useRef(0);
  useFrame((_, delta) => {
    timeRef.current += delta;
    if (ref.current) {
      ref.current.rotation.y += delta * 0.32;
      // breath pulse — subtle scale oscillation using cosine
      const breath = 0.98 + 0.02 * Math.cos(timeRef.current * 2.5);
      ref.current.scale.setScalar(breath);
      // animate emissive rainbow across all meshes
      const rainbow = cosineRainbow(timeRef.current);
      cloned.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if ((mesh as THREE.Mesh).isMesh && (mesh.material as THREE.Material)) {
          (mesh.material as THREE.MeshPhysicalMaterial).emissive = rainbow;
        }
      });
    }
  });

  return (
    <group ref={ref}>
      <primitive object={cloned} scale={0.95} />
      {sparkles && (
        <Sparkles
          count={45}
          scale={[3, 3, 2]}
          size={2.2}
          speed={0.4}
          opacity={0.5}
          color="#ff2d92"
        />
      )}
    </group>
  );
}

// preload helper
export function preloadModels(urls: string[]) {
  urls.forEach((u) => useGLTF.preload(u));
}
