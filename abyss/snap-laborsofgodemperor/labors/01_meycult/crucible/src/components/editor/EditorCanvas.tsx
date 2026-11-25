import { useState, useRef, useCallback, useEffect, type WheelEvent } from "react";
import { Stage, Layer, Transformer } from "react-konva";
import type Konva from "konva";
import { useToolStore } from "@/stores/toolStore";
import { useViewportStore } from "@/stores/viewportStore";
import { useCardTemplateStore } from "@/stores/cardTemplateStore";
import { useCanvasKeyboard } from "@/hooks/useCanvasKeyboard";
import { applyToolCursor } from "@/lib/toolCursors";
import { snapToGrid } from "@/lib/snapEngine";
import { ContentLayer } from "./ContentLayer";
import { GridLayer } from "./GridLayer";
import { UILayer } from "./UILayer";
import { DrawingPreview } from "./DrawingPreview";

import type { CardLayer } from "@/lib/templateParser";

interface EditorCanvasProps {
  layers: CardLayer[];
  selectedIds: string[];
  collapsedGroups: Set<string>;
  onSelect: (id: string, e: unknown) => void;
  onMultiSelect: (ids: string[]) => void;
  onAddLayer: (layer: Record<string, unknown>) => void;
  width: number;
  height: number;
  stageRef: React.RefObject<any | null>;
}

export type EditorCanvasHandle = { stage: Konva.Stage | null };

export function EditorCanvas({
  layers,
  selectedIds,
  collapsedGroups,
  onSelect,
  onMultiSelect,
  onAddLayer,
  width,
  height,
  stageRef: stageRefProp,
}: EditorCanvasProps) {
  const stageRef = useRef<Konva.Stage | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);

  useEffect(() => {
    if (stageRefProp) (stageRefProp as any).current = stageRef.current;
  }, [stageRefProp]);

  const activeTool = useToolStore((s) => s.activeTool);
  const setActiveTool = useToolStore((s) => s.setActiveTool);
  const fillColor = useToolStore((s) => s.fillColor);
  const fontSize = useToolStore((s) => s.fontSize);
  const fontFamily = useToolStore((s) => s.fontFamily);
  const snapEnabled = useToolStore((s) => s.snapEnabled);
  const gridSize = useToolStore((s) => s.gridSize);

  const viewport = useViewportStore();

  const [drawState, setDrawState] = useState({
    isDrawing: false,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
  });
  const [selectionBox, setSelectionBox] = useState<{
    visible: boolean;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }>({ visible: false, x1: 0, y1: 0, x2: 0, y2: 0 });

  useCanvasKeyboard(stageRef, containerRef, true);

  useEffect(() => {
    const container = stageRef.current?.container();
    if (container) {
      applyToolCursor(container as HTMLDivElement, activeTool);
    }
  }, [activeTool]);

  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    if (selectedIds.length === 0) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;
    const nodes: Konva.Node[] = [];
    for (const id of selectedIds) {
      const node = stage.findOne(`#${id}`);
      if (node) nodes.push(node);
    }
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedIds]);

  const getWorldPos = useCallback(
    (stage: Konva.Stage) => {
      const pos = stage.getPointerPosition();
      if (!pos) return { x: 0, y: 0 };
      return {
        x: (pos.x - viewport.x) / viewport.scale,
        y: (pos.y - viewport.y) / viewport.scale,
      };
    },
    [viewport.x, viewport.y, viewport.scale],
  );

  const handleWheel = useCallback(
    (e: WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;
      stage.setPointersPositions(e.nativeEvent as unknown as PointerEvent);
      const pointer = stage.getPointerPosition();
      if (!pointer) return;
      const scaleBy = 1.05;
      const oldScale = viewport.scale;
      const direction = e.deltaY > 0 ? -1 : 1;
      const newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;
      const clamped = Math.max(0.1, Math.min(10, newScale));
      const mousePointTo = {
        x: (pointer.x - viewport.x) / oldScale,
        y: (pointer.y - viewport.y) / oldScale,
      };
      useViewportStore.setState({
        scale: clamped,
        x: pointer.x - mousePointTo.x * clamped,
        y: pointer.y - mousePointTo.y * clamped,
      });
    },
    [viewport.scale, viewport.x, viewport.y],
  );

  const handleMouseDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const stage = stageRef.current;
      if (!stage) return;

      const clickedOnStage = e.target === stage;

      if (activeTool === "select" && !clickedOnStage) {
        return;
      }

      const world = getWorldPos(stage);

      if (activeTool === "hand" || (activeTool === "select" && e.evt instanceof MouseEvent && e.evt.button === 1)) {
        setDrawState({ isDrawing: true, startX: e.evt instanceof MouseEvent ? e.evt.clientX : 0, startY: e.evt instanceof MouseEvent ? e.evt.clientY : 0, currentX: e.evt instanceof MouseEvent ? e.evt.clientX : 0, currentY: e.evt instanceof MouseEvent ? e.evt.clientY : 0 });
        return;
      }

      if (clickedOnStage && activeTool === "select") {
        setSelectionBox({ visible: true, x1: world.x, y1: world.y, x2: world.x, y2: world.y });
        return;
      }

      if (clickedOnStage && (activeTool === "rectangle" || activeTool === "ellipse" || activeTool === "line")) {
        const snapped = snapEnabled
          ? { x: snapToGrid(world.x, gridSize), y: snapToGrid(world.y, gridSize) }
          : world;
        setDrawState({
          isDrawing: true,
          startX: snapped.x,
          startY: snapped.y,
          currentX: snapped.x,
          currentY: snapped.y,
        });
        return;
      }

      if (clickedOnStage && activeTool === "text") {
        const layerId = `layer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        onAddLayer({
          id: layerId,
          type: "text",
          name: "New Text",
          x: world.x,
          y: world.y,
          width: 200,
          height: 40,
          content: "Type here",
          fontFamily,
          fontSize,
          color: fillColor,
          textAlign: "left",
          parent: null,
          visible: true,
          locked: false,
          opacity: 1,
          rotation: 0,
          zIndex: (layers?.length || 0) + 1,
        });
        setActiveTool("select");
        return;
      }

      if (clickedOnStage && activeTool === "eyedropper") {
        try {
          const canvas = stage.toCanvas({ pixelRatio: 1 });
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const pixel = ctx.getImageData(world.x, world.y, 1, 1).data;
            const hex = "#" + ((1 << 24) + (pixel[0] << 16) + (pixel[1] << 8) + pixel[2]).toString(16).slice(1);
            useToolStore.getState().setFillColor(hex);
          }
        } catch {}
        setActiveTool("select");
        return;
      }
    },
    [activeTool, getWorldPos, snapEnabled, gridSize, fillColor, fontSize, fontFamily, onAddLayer, layers, setActiveTool],
  );

  const handleMouseMove = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const stage = stageRef.current;
      if (!stage) return;

      if (activeTool === "hand" && drawState.isDrawing) {
        const dx = (e.evt as MouseEvent).clientX - drawState.startX;
        const dy = (e.evt as MouseEvent).clientY - drawState.startY;
        useViewportStore.setState({ x: viewport.x + dx, y: viewport.y + dy });
        setDrawState((s) => ({ ...s, startX: (e.evt as MouseEvent).clientX, startY: (e.evt as MouseEvent).clientY }));
        return;
      }

      if (selectionBox.visible) {
        const world = getWorldPos(stage);
        setSelectionBox((s) => ({ ...s, x2: world.x, y2: world.y }));
        return;
      }

      if (drawState.isDrawing && (activeTool === "rectangle" || activeTool === "ellipse" || activeTool === "line")) {
        let world = getWorldPos(stage);
        if (snapEnabled) {
          world = { x: snapToGrid(world.x, gridSize), y: snapToGrid(world.y, gridSize) };
        }
        if ((e.evt as MouseEvent).shiftKey) {
          const w = Math.abs(world.x - drawState.startX);
          const h = Math.abs(world.y - drawState.startY);
          const size = Math.max(w, h);
          world = {
            x: drawState.startX + (world.x > drawState.startX ? 1 : -1) * size,
            y: drawState.startY + (world.y > drawState.startY ? 1 : -1) * size,
          };
        }
        setDrawState((s) => ({ ...s, currentX: world.x, currentY: world.y }));
      }
    },
    [activeTool, drawState.isDrawing, drawState.startX, drawState.startY, selectionBox.visible, getWorldPos, snapEnabled, gridSize, viewport.x, viewport.y],
  );

  const handleMouseUp = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;

    if (activeTool === "hand") {
      setDrawState({ isDrawing: false, startX: 0, startY: 0, currentX: 0, currentY: 0 });
      return;
    }

    if (selectionBox.visible) {
      setTimeout(() => {
        const box = {
          x: Math.min(selectionBox.x1, selectionBox.x2),
          y: Math.min(selectionBox.y1, selectionBox.y2),
          width: Math.abs(selectionBox.x2 - selectionBox.x1),
          height: Math.abs(selectionBox.y2 - selectionBox.y1),
        };
        const shapes = stage.find(".selectable").filter((node) => {
          const r = node.getClientRect();
          return (
            r.x + r.width > box.x &&
            r.x < box.x + box.width &&
            r.y + r.height > box.y &&
            r.y < box.y + box.height
          );
        });
        onMultiSelect(shapes.map((n) => n.id()));
        setSelectionBox({ visible: false, x1: 0, y1: 0, x2: 0, y2: 0 });
      }, 0);
      return;
    }

    if (drawState.isDrawing) {
      const w = Math.abs(drawState.currentX - drawState.startX);
      const h = Math.abs(drawState.currentY - drawState.startY);
      if (w > 5 || h > 5) {
        const x = Math.min(drawState.startX, drawState.currentX);
        const y = Math.min(drawState.startY, drawState.currentY);
        const layerId = `layer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const type = activeTool === "ellipse" ? "shape" : (activeTool === "line" ? "shape" : "shape");
        onAddLayer({
          id: layerId,
          type,
          name: activeTool === "ellipse" ? "Ellipse" : activeTool === "line" ? "Line" : "Rectangle",
          x, y,
          width: w,
          height: h,
          fillColor,
          shapeType: activeTool === "ellipse" ? "ellipse" : "rectangle",
          parent: null,
          visible: true,
          locked: false,
          opacity: 1,
          rotation: 0,
          zIndex: (layers?.length || 0) + 1,
        });
      }
      setDrawState({ isDrawing: false, startX: 0, startY: 0, currentX: 0, currentY: 0 });
      setActiveTool("select");
    }
  }, [activeTool, selectionBox, drawState, fillColor, onAddLayer, onMultiSelect, layers, setActiveTool, stageRef]);

  return (
    <div
      ref={containerRef}
      style={{ width, height, overflow: "hidden", cursor: "default", background: "#030d07" }}
      onWheel={handleWheel}
    >
      <Stage
        ref={stageRef}
        width={width}
        height={height}
        scaleX={viewport.scale}
        scaleY={viewport.scale}
        x={viewport.x}
        y={viewport.y}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
        onClick={(e) => {
          if (e.target === e.target.getStage()) {
            setActiveTool("select");
          }
        }}
        onContextMenu={(e) => e.evt.preventDefault()}
      >
        <GridLayer width={750} height={1050} />
        <Layer name="content">
          <ContentLayer
            layers={layers}
            selectedIds={selectedIds}
            collapsedGroups={collapsedGroups}
            onSelect={onSelect}
            stageRef={stageRef as React.RefObject<Konva.Stage | null>}
          />
        </Layer>
        <Layer name="ui">
          <Transformer
            ref={transformerRef}
            resizeEnabled
            rotateEnabled
            keepRatio={false}
            anchorFill="#ffffff"
            anchorStroke="#22e06a"
            anchorSize={8}
            anchorCornerRadius={3}
            borderStroke="#22e06a"
            borderStrokeWidth={1.5}
            borderDash={[4, 3]}
            enabledAnchors={[
              "top-left", "top-center", "top-right",
              "middle-left", "middle-right",
              "bottom-left", "bottom-center", "bottom-right",
            ]}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 10 || newBox.height < 10) return oldBox;
              return newBox;
            }}
            rotateAnchorCursor="grab"
            onTransformEnd={(e) => {
              const node = e.target;
              if (!node) return;
              const scaleX = node.scaleX();
              const scaleY = node.scaleY();
              node.scaleX(1);
              node.scaleY(1);
              const store = useCardTemplateStore.getState();
              const layer = store.selectedTemplate?.layers.find((l) => l.id === node.id());
              if (!layer) return;
              store.updateLayer(node.id(), {
                x: node.x(),
                y: node.y(),
                width: Math.max(5, node.width() * scaleX),
                height: Math.max(5, node.height() * scaleY),
                rotation: node.rotation(),
              } as Record<string, unknown>);
            }}
          />
          <UILayer selectionBox={selectionBox} />
        </Layer>
      </Stage>
      <DrawingPreview
        tool={activeTool}
        startX={drawState.startX}
        startY={drawState.startY}
        currentX={drawState.currentX}
        currentY={drawState.currentY}
        visible={drawState.isDrawing}
      />
    </div>
  );
}
