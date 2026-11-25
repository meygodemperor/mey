import { Layer, Rect } from "react-konva";
import type Konva from "konva";

interface UILayerProps {
  selectionBox: {
    visible: boolean;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null;
}

export function UILayer({ selectionBox }: UILayerProps) {
  return (
    <Layer name="ui" listening={false}>
      {selectionBox?.visible && (
        <Rect
          x={Math.min(selectionBox.x1, selectionBox.x2)}
          y={Math.min(selectionBox.y1, selectionBox.y2)}
          width={Math.abs(selectionBox.x2 - selectionBox.x1)}
          height={Math.abs(selectionBox.y2 - selectionBox.y1)}
          fill="rgba(34, 224, 106, 0.08)"
          stroke="#22e06a"
          strokeWidth={1}
          dash={[5, 5]}
          listening={false}
        />
      )}
    </Layer>
  );
}
