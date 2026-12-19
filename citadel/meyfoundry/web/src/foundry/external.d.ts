/** Minimal ambient types for the two §3 deps that ship no .d.ts. */

declare module "isosurface" {
  export interface IsoMesh {
    positions: number[][];
    cells: number[][];
  }
  export function surfaceNets(
    dims: [number, number, number],
    potential: (x: number, y: number, z: number) => number,
    bounds?: [
      [number, number, number],
      [number, number, number],
    ],
  ): IsoMesh;
  export function marchingCubes(
    dims: [number, number, number],
    potential: (x: number, y: number, z: number) => number,
    bounds?: [
      [number, number, number],
      [number, number, number],
    ],
  ): IsoMesh;
  export function marchingTetrahedra(
    dims: [number, number, number],
    potential: (x: number, y: number, z: number) => number,
    bounds?: [
      [number, number, number],
      [number, number, number],
    ],
  ): IsoMesh;
  const _default: {
    surfaceNets: typeof surfaceNets;
    marchingCubes: typeof marchingCubes;
    marchingTetrahedra: typeof marchingTetrahedra;
  };
  export default _default;
}

declare module "@poqpoq/voxel-skinner" {
  export interface VoxelSkinResult {
    skinIndices: Uint16Array;
    skinWeights: Float32Array;
    stats?: unknown;
  }
  export function computeSkinWeights(
    positions: Float32Array,
    indices: Uint32Array,
    bones: {
      head: [number, number, number];
      tail: [number, number, number];
    }[],
    options?: {
      resolution?: number;
      maxInfluences?: number;
      smoothing?: number;
      threshold?: number;
    },
  ): VoxelSkinResult;
}
