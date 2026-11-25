import { useCallback, useRef } from "react";
import type Konva from "konva";
import { useViewportStore } from "@/stores/viewportStore";

export function useViewport(stageRef: React.RefObject<Konva.Stage | null>) {
  const viewport = useViewportStore();

  const zoomTo = useCallback(
    (newScale: number, cx?: number, cy?: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const width = stage.width();
      const height = stage.height();
      const centerX = cx ?? width / 2;
      const centerY = cy ?? height / 2;
      const oldScale = viewport.scale;
      const clampedScale = Math.max(0.1, Math.min(10, newScale));
      const mousePointTo = {
        x: (centerX - viewport.x) / oldScale,
        y: (centerY - viewport.y) / oldScale,
      };
      useViewportStore.setState({
        scale: clampedScale,
        x: centerX - mousePointTo.x * clampedScale,
        y: centerY - mousePointTo.y * clampedScale,
      });
    },
    [viewport.scale, viewport.x, viewport.y, stageRef],
  );

  const fitToScreen = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    viewport.reset(stage.width(), stage.height());
  }, [viewport, stageRef]);

  const resetZoom = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    useViewportStore.setState({ scale: 0.5, x: (stage.width() - 750) / 2, y: (stage.height() - 1050) / 2 });
  }, [stageRef]);

  return { zoomTo, fitToScreen, resetZoom };
}
