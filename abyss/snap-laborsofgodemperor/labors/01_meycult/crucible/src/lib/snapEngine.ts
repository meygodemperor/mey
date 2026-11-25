export function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}

export function snapPosition(
  x: number,
  y: number,
  gridSize: number,
  enabled: boolean,
): { x: number; y: number } {
  if (!enabled) return { x, y };
  return { x: snapToGrid(x, gridSize), y: snapToGrid(y, gridSize) };
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getBoundingBox(layers: Bounds[]): Bounds | null {
  if (layers.length === 0) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const l of layers) {
    if (l.x < minX) minX = l.x;
    if (l.y < minY) minY = l.y;
    if (l.x + l.width > maxX) maxX = l.x + l.width;
    if (l.y + l.height > maxY) maxY = l.y + l.height;
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export type AlignAxis = "left" | "center-h" | "right" | "top" | "center-v" | "bottom";

export function calculateAlignment(
  layers: Bounds[],
  alignment: AlignAxis,
  canvasBounds?: Bounds,
): { id: number }[] {
  if (layers.length === 0) return [];

  const ref = canvasBounds && layers.length === 1
    ? canvasBounds
    : getBoundingBox(layers)!;

  const isHorizontal = alignment.includes("h") || alignment === "left" || alignment === "right";

  return layers.map((layer) => {
    switch (alignment) {
      case "left":
        return { id: 1, left: ref.x - layer.x };
      case "center-h":
        return { id: 2, left: (ref.x + ref.width / 2) - (layer.x + layer.width / 2) };
      case "right":
        return { id: 3, left: (ref.x + ref.width) - (layer.x + layer.width) };
      case "top":
        return { id: 4, top: ref.y - layer.y };
      case "center-v":
        return { id: 5, top: (ref.y + ref.height / 2) - (layer.y + layer.height / 2) };
      case "bottom":
        return { id: 6, top: (ref.y + ref.height) - (layer.y + layer.height) };
    }
  }) as unknown as { id: number }[];
}
