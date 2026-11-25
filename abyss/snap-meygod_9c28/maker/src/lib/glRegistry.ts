/** Registry of live WebGL canvases, keyed by layer id.
 * The 3D sigil layers render in their own R3F canvases (live, animated);
 * image/video export pulls the current frame from here. Requires
 * preserveDrawingBuffer (set in Sigil3DLayer) so reads are valid anytime. */

const canvases = new Map<string, HTMLCanvasElement>();

export function registerLayerCanvas(id: string, canvas: HTMLCanvasElement): void {
  canvases.set(id, canvas);
}

export function unregisterLayerCanvas(id: string): void {
  canvases.delete(id);
}

export function layerCanvas(id: string): HTMLCanvasElement | undefined {
  return canvases.get(id);
}
