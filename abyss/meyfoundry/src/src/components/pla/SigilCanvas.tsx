"use client";

import { Canvas } from "@react-three/fiber";
import { Environment, ContactShadows, Center, Bounds } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import RealModel from "./RealModel";

export default function SigilCanvas() {
  return (
    <div className="h-[280px] md:h-[320px] bg-transparent overflow-hidden flex items-center justify-center">
      <Canvas camera={{ position: [0, 0.4, 4.8], fov: 34 }} gl={{ antialias: true, alpha: true }} shadows dpr={[1, 1.5]}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[4, 6, 4]} intensity={1.8} castShadow />
        <directionalLight position={[-3, 4, -2]} intensity={0.45} />
        <Bounds fit clip observe margin={1.2}>
          <Center>
            <RealModel url="/models/sigil.glb" color="#ff0606" />
          </Center>
        </Bounds>
        <Environment preset="studio" />
        <ContactShadows position={[0, -1.0, 0]} opacity={0.14} scale={5} blur={2.5} far={3} />
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur intensity={0.58} luminanceThreshold={0.58} luminanceSmoothing={0.28} radius={0.32} />
          <Vignette darkness={1.05} offset={0.25} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
