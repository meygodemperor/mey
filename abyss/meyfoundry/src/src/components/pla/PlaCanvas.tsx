"use client";

import { Canvas, type RootState } from "@react-three/fiber";
import { Environment, ContactShadows, Center, Bounds } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import PlaModel, { neonColorForSeed } from "./PlaModel";
import RealModel from "./RealModel";

const MODEL_MAP: Record<number, string> = {
  0: "/models/popular/qKICY6xla2.glb", // cat Quaternius
  1: "/models/popular/2f54vbV0In.glb", // cat variant
  2: "/models/popular/VBvzjFIYws.glb", // dragon
  3: "/models/popular/LlwD0QNUPj.glb", // dragon evolved
  4: "/models/popular/Kr4kr7OCCQ.glb", // houseplant
  5: "/models/popular/7img3RnfCzZ.glb", // vase
  6: "/models/popular/d_AWzg-w7af.glb", // fidget spinner
  7: "/models/popular/50sLsNkFOa.glb", // marsey cat
  8: "/models/sigil.glb", // sigil
  9: "/models/fidget_spinner_sigil.glb", // sigil spinner
};

export default function PlaCanvas({
  seed,
  color,
  variant,
  modelUrl,
  onCreated,
  fx = true,
  opaque = false,
  safe = false,
}: {
  seed: number;
  color?: string;
  variant?: "cat" | "dragon" | "vase" | "fidget" | "auto";
  modelUrl?: string;
  onCreated?: (state: RootState) => void;
  /** Disable postprocessing (bloom/vignette) — used for poster capture. */
  fx?: boolean;
  /** Opaque canvas (no alpha) — works around SwiftShader alpha compositing. */
  opaque?: boolean;
  /** Minimal GL (no AA, no shadows) — poster capture under SwiftShader. */
  safe?: boolean;
}) {
  const resolved = color ?? neonColorForSeed(seed);
  const v = variant ?? "auto";
  const modelSeed = v === "cat" ? seed + 100 : v === "dragon" ? seed + 200 : v === "vase" ? seed + 300 : v === "fidget" ? seed + 400 : seed;
  const resolvedUrl = modelUrl ?? MODEL_MAP[((seed % 10) + 10) % 10] ?? MODEL_MAP[0];
  return (
    <div className="h-[340px] md:h-[400px] bg-transparent overflow-hidden flex items-center justify-center relative">
      <Canvas
        dpr={safe ? 1 : [1, 1.5]}
        gl={
          safe
            ? {
                antialias: false,
                alpha: false,
                stencil: false,
                depth: true,
                powerPreference: "low-power",
                preserveDrawingBuffer: true,
              }
            : { antialias: true, alpha: true }
        }
        camera={{ position: [0, 0.35, 5.0], fov: 36 }}
        shadows={!safe}
        onCreated={onCreated}
        style={{ width: "100%", height: "100%", background: "transparent" }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 6, 4]} intensity={2.0} castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[-3, 4, -2]} intensity={0.45} />
        {/* Real downloaded GLB models — no prim shapes — with auto-fit to prevent clipping */}
        <Bounds fit clip observe margin={1.15}>
          <Center>
            {resolvedUrl.endsWith(".glb") ? (
              <RealModel url={resolvedUrl} color={resolved} sparkles={!safe} />
            ) : (
              <PlaModel seed={modelSeed} color={resolved} />
            )}
          </Center>
        </Bounds>
        {!safe && <Environment preset="studio" />}
        {!safe && <ContactShadows position={[0, -1.05, 0]} opacity={0.10} scale={5} blur={2.6} far={3.2} />}
        {fx && (
          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur intensity={0.58} luminanceThreshold={0.58} luminanceSmoothing={0.28} radius={0.32} />
            <Vignette darkness={1.05} offset={0.25} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
