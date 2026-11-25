import { Layer, Circle } from "react-konva";
import { useToolStore } from "@/stores/toolStore";

interface GridLayerProps {
  width: number;
  height: number;
}

export function GridLayer({ width, height }: GridLayerProps) {
  const gridVisible = useToolStore((s) => s.gridVisible);
  const gridSize = useToolStore((s) => s.gridSize);

  if (!gridVisible) return null;

  const dots: { x: number; y: number }[] = [];
  for (let x = 0; x <= width; x += gridSize) {
    for (let y = 0; y <= height; y += gridSize) {
      dots.push({ x, y });
    }
  }

  return (
    <Layer listening={false}>
      {dots.map((d, i) => (
        <Circle
          key={i}
          x={d.x}
          y={d.y}
          radius={0.8}
          fill="#444"
          listening={false}
          perfectDrawEnabled={false}
        />
      ))}
    </Layer>
  );
}
