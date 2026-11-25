import { Rect, Ellipse } from "react-konva";
import { useToolStore, type Tool } from "@/stores/toolStore";

interface DrawingPreviewProps {
  tool: Tool;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  visible: boolean;
}

export function DrawingPreview({
  tool,
  startX,
  startY,
  currentX,
  currentY,
  visible,
}: DrawingPreviewProps) {
  if (!visible) return null;

  const x = Math.min(startX, currentX);
  const y = Math.min(startY, currentY);
  const w = Math.abs(currentX - startX);
  const h = Math.abs(currentY - startY);

  if (w < 2 && h < 2) return null;

  const commonProps = {
    stroke: "#22e06a",
    strokeWidth: 1,
    dash: [6, 4] as number[],
    fill: "rgba(34, 224, 106, 0.08)",
    listening: false,
    perfectDrawEnabled: false,
  };

  if (tool === "ellipse") {
    return (
      <Ellipse
        x={x + w / 2}
        y={y + h / 2}
        radiusX={w / 2}
        radiusY={h / 2}
        {...commonProps}
      />
    );
  }

  // rectangle or line
  if (tool === "line") {
    return (
      <Rect
        x={x}
        y={y}
        width={w}
        height={h}
        {...commonProps}
        strokeWidth={2}
        dash={[]}
      />
    );
  }

  return (
    <Rect
      x={x}
      y={y}
      width={w}
      height={h}
      {...commonProps}
    />
  );
}
