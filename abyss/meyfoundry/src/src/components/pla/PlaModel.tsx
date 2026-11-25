"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export const NEON_SPECTRUM = [
  "#ff3b30",
  "#ff9500",
  "#ffcc02",
  "#4cd964",
  "#5ac8fa",
  "#5856d6",
  "#ff2d92",
] as const;

export function neonColorForSeed(seed: number): string {
  return NEON_SPECTRUM[((seed % NEON_SPECTRUM.length) + NEON_SPECTRUM.length) % NEON_SPECTRUM.length];
}

type Props = { seed: number; color?: string };

export default function PlaModel({ seed, color }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const resolvedColor = color ?? neonColorForSeed(seed);
  const variant = ((seed % 8) + 8) % 8;

  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.32;
  });

  // Shared PLA material props — vivid neon but soft PLA sheen
  const matProps = {
    color: resolvedColor,
    roughness: 0.46,
    metalness: 0,
    clearcoat: 0.26,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.9,
  } as const;

  // Pick model by variant: cats, dragon, vase, spinner, etc. — both cats + viral
  if (variant === 0) {
    // Cute low-poly cat — head + ears + body (cat 1)
    return (
      <group ref={groupRef}>
        <mesh castShadow position={[0, 0.35, 0]}>
          <sphereGeometry args={[0.55, 16, 12]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[-0.28, 0.85, 0]} rotation={[0, 0, 0.25]}>
          <coneGeometry args={[0.22, 0.45, 8]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[0.28, 0.85, 0]} rotation={[0, 0, -0.25]}>
          <coneGeometry args={[0.22, 0.45, 8]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[0, -0.35, 0]} scale={[0.9, 1.1, 0.7]}>
          <sphereGeometry args={[0.5, 14, 10]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[0, -0.65, 0.35]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.04, 0.6, 8]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      </group>
    );
  }
  if (variant === 1) {
    // Flexi cat / wiggly — torus segments
    return (
      <group ref={groupRef}>
        <mesh castShadow position={[0, 0.45, 0]}>
          <sphereGeometry args={[0.48, 14, 12]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} castShadow position={[0, -0.15 - i * 0.22, 0]} rotation={[0, 0, (i % 2 ? 0.15 : -0.15)]}>
            <torusGeometry args={[0.28, 0.14, 8, 16]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
        ))}
        <mesh castShadow position={[0, -0.95, 0.2]} rotation={[0.6, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.03, 0.7, 8]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      </group>
    );
  }
  if (variant === 2) {
    // Crystal dragon — torusKnot + icosa head
    return (
      <group ref={groupRef}>
        <mesh castShadow>
          <torusKnotGeometry args={[0.55, 0.16, 90, 12, 2, 3]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[0.85, 0.35, 0]} rotation={[0, 0.8, 0]}>
          <icosahedronGeometry args={[0.38, 1]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      </group>
    );
  }
  if (variant === 3) {
    // Dummy 13 articulated — boxes + spheres joints
    return (
      <group ref={groupRef}>
        <mesh castShadow position={[0, 0.5, 0]}>
          <sphereGeometry args={[0.32, 12, 10]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[0, 0.05, 0]}>
          <boxGeometry args={[0.55, 0.7, 0.35]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[-0.45, 0.1, 0]} rotation={[0, 0, 0.3]}>
          <capsuleGeometry args={[0.12, 0.45, 6, 12]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[0.45, 0.1, 0]} rotation={[0, 0, -0.3]}>
          <capsuleGeometry args={[0.12, 0.45, 6, 12]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[-0.22, -0.6, 0]}>
          <capsuleGeometry args={[0.13, 0.5, 6, 12]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[0.22, -0.6, 0]}>
          <capsuleGeometry args={[0.13, 0.5, 6, 12]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      </group>
    );
  }
  if (variant === 4) {
    // Bamboo vase — lathe profile cylinder
    return (
      <group ref={groupRef}>
        <mesh castShadow>
          <cylinderGeometry args={[0.55, 0.78, 1.45, 24]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh castShadow position={[0, 0.72, 0]}>
          <torusGeometry args={[0.55, 0.06, 12, 24]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      </group>
    );
  }
  if (variant === 5) {
    // Twisty vase fidget — twisted stack of tori
    return (
      <group ref={groupRef}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} castShadow position={[0, -0.45 + i * 0.32, 0]} rotation={[0, i * 0.55, 0]}>
            <torusGeometry args={[0.42 - i * 0.05, 0.1, 10, 20]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
        ))}
      </group>
    );
  }
  if (variant === 6) {
    // Spinner — 3-lobe torus + center
    return (
      <group ref={groupRef}>
        <mesh castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.16, 16]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} castShadow position={[Math.cos((i * 2 * Math.PI) / 3) * 0.55, Math.sin((i * 2 * Math.PI) / 3) * 0.55, 0]} rotation={[0, 0, (i * 2 * Math.PI) / 3]}>
            <cylinderGeometry args={[0.2, 0.2, 0.14, 16]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
        ))}
      </group>
    );
  }
  // 7: ashtray — shallow cylinder
  return (
    <group ref={groupRef}>
      <mesh castShadow>
        <cylinderGeometry args={[0.95, 1.02, 0.42, 28]} />
        <meshPhysicalMaterial {...matProps} />
      </mesh>
      <mesh position={[0, 0.21, 0]}>
        <cylinderGeometry args={[0.78, 0.78, 0.04, 28]} />
        <meshPhysicalMaterial {...matProps} color={new THREE.Color(resolvedColor).multiplyScalar(0.92) as unknown as string} roughness={0.52} metalness={0} clearcoat={0.2} clearcoatRoughness={0.45} envMapIntensity={0.8} />
      </mesh>
    </group>
  );
}
