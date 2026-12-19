import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { PIECES } from "@/lib/pieces";
import { buildCatalog } from "../catalog";
import { BONE_NAME_ALIASES } from "../garment";
import { loadBase } from "./helpers";

/**
 * Phase C2 loader test: EVERY registered asset (wearable PieceDef
 * GLBs + vendored catalog entries) must load headless in Node,
 * contain finite geometry, and — when skinned — bind every
 * weighted joint to the shared 65-bone rig directly or via the
 * Phase C2 alias map. Zero-weight unmapped joints (IK poles,
 * eyelids) are tolerated and reported in the failure list only
 * when they carry weight.
 */

(globalThis as unknown as Record<string, unknown>).self = globalThis;

function collectUrls(): Map<string, string> {
  const urls = new Map<string, string>(); // url -> label
  for (const def of PIECES) {
    if (def.kind !== "glb" && def.kind !== "glb-group") continue;
    for (const u of def.urls ?? []) urls.set(u, def.id);
  }
  for (const entry of buildCatalog(PIECES)) {
    if (entry.source === "vendored" && entry.url) urls.set(entry.url, entry.id);
  }
  return urls;
}

describe("registered assets load + bind (Phase C2)", () => {
  it("every wearable/catalog GLB loads headless, finite, joints resolve", async () => {
    const { skeleton } = await loadBase("superhero-male");
    const bodyNames = new Set(skeleton.bones.map((b) => b.name));
    const urls = collectUrls();
    expect(urls.size).toBeGreaterThan(80);
    const violations: string[] = [];
    for (const [url, label] of urls) {
      const path = fileURLToPath(new URL(`../../../public${url}`, import.meta.url));
      let data: Buffer;
      try {
        data = readFileSync(path);
      } catch {
        violations.push(`${label} ${url}: file missing`);
        continue;
      }
      let gltf;
      try {
        gltf = await new GLTFLoader().parseAsync(
          data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer,
          "",
        );
      } catch (e) {
        violations.push(`${label} ${url}: parse failed ${String(e).slice(0, 120)}`);
        continue;
      }
      let meshes = 0;
      gltf.scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        meshes++;
        const pos = mesh.geometry.getAttribute("position") as THREE.BufferAttribute | null;
        if (!pos) {
          violations.push(`${label} ${url}: mesh without positions`);
          return;
        }
        // NOTE: GLTFLoader may return interleaved attributes — read
        // per-vertex components, never the raw backing array
        for (let i = 0; i < pos.count && !violations.some((v) => v.includes(label)); i++) {
          for (let k = 0; k < pos.itemSize; k++) {
            if (!Number.isFinite(pos.getComponent(i, k))) {
              violations.push(`${label} ${url}: non-finite position at vertex ${i}`);
              break;
            }
          }
        }
        const sm = mesh as THREE.SkinnedMesh;
        if (sm.isSkinnedMesh && sm.skeleton) {
          const si = mesh.geometry.getAttribute("skinIndex") as THREE.BufferAttribute | null;
          const sw = mesh.geometry.getAttribute("skinWeight") as THREE.BufferAttribute | null;
          const maxWeight = new Map<number, number>();
          if (si && sw) {
            for (let i = 0; i < si.count; i++) {
              for (let k = 0; k < si.itemSize; k++) {
                const j = si.getComponent(i, k);
                const w = sw.getComponent(i, k);
                if (w > (maxWeight.get(j) ?? 0)) maxWeight.set(j, w);
              }
            }
          }
          sm.skeleton.bones.forEach((bone, j) => {
            const resolved =
              bodyNames.has(bone.name) || bodyNames.has(BONE_NAME_ALIASES[bone.name] ?? "");
            const w = maxWeight.get(j) ?? 0;
            if (!resolved && w > 0.001) {
              violations.push(`${label} ${url}: joint ${bone.name} unmapped (maxW ${w.toFixed(3)})`);
            }
          });
        }
      });
      if (meshes === 0) violations.push(`${label} ${url}: no meshes`);
    }
    expect(violations, violations.join("\n")).toEqual([]);
  }, 600000);
});
