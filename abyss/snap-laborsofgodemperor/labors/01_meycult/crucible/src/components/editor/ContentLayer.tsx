import { useCallback, useRef } from "react";
import {
  Rect,
  Ellipse,
  Text as KonvaText,
  Group,
  Image as KonvaImage,
} from "react-konva";
import type Konva from "konva";
import useImage from "use-image";
import type { CardLayer } from "@/lib/templateParser";
import { useToolStore } from "@/stores/toolStore";
import { useCardTemplateStore } from "@/stores/cardTemplateStore";
import { snapToGrid } from "@/lib/snapEngine";
import { createTextEditor } from "./textEditing";

interface ContentLayerProps {
  layers: CardLayer[];
  selectedIds: string[];
  collapsedGroups: Set<string>;
  onSelect: (id: string, e: unknown) => void;
  stageRef: React.RefObject<Konva.Stage | null>;
}

export function ContentLayer({
  layers,
  selectedIds,
  collapsedGroups,
  onSelect,
  stageRef,
}: ContentLayerProps) {
  const activeTool = useToolStore((s) => s.activeTool);
  const snapEnabled = useToolStore((s) => s.snapEnabled);
  const gridSize = useToolStore((s) => s.gridSize);
  const updateLayer = useCardTemplateStore((s) => s.updateLayer);

  const nodeRefs = useRef<Map<string, Konva.Node>>(new Map());

  const sorted = [...layers]
    .filter((l) => l.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  const isSelectMode = activeTool === "select";
  const parentMap = new Map<string | null, CardLayer[]>();
  for (const l of sorted) {
    const key = l.parent;
    if (!parentMap.has(key)) parentMap.set(key, []);
    parentMap.get(key)!.push(l);
  }

  function dragBound(pos: { x: number; y: number }) {
    if (!snapEnabled) return pos;
    return {
      x: snapToGrid(pos.x, gridSize),
      y: snapToGrid(pos.y, gridSize),
    };
  }

  function renderLayer(layer: CardLayer): React.ReactNode {
    const isSelected = selectedIds.includes(layer.id);
    const children = parentMap.get(layer.id) || [];

    const common = {
      id: layer.id,
      ref: (node: Konva.Node | null) => {
        if (node) nodeRefs.current.set(layer.id, node);
      },
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height,
      rotation: layer.rotation,
      opacity: layer.opacity,
      draggable: isSelectMode && !layer.locked,
      name: "selectable",
      listening: !layer.locked,
      onClick: (e: any) => onSelect(layer.id, e),
      onTap: (e: any) => onSelect(layer.id, e),
      dragBoundFunc: dragBound,
      onDragEnd: (e: any) => {
        const node = e.target;
        updateLayer(layer.id, {
          x: node.x(),
          y: node.y(),
        } as Record<string, unknown>);
      },
    };

    if (layer.type === "group") {
      return children.length > 0 ? null : null;
    }

    if (layer.type === "text") {
      return (
        <KonvaText
          key={layer.id}
          {...common}
          text={layer.content || ""}
          fontSize={layer.fontSize || 24}
          fontFamily={layer.fontFamily || "Cabin"}
          fontStyle={
            ((layer.fontWeight === "bold" || layer.fontWeight === "700") ? "bold" : "normal") +
            (layer.fontStyle === "italic" ? " italic" : "")
          }
          fill={layer.color || "#fff"}
          align={(layer.textAlign as "left" | "center" | "right") || "left"}
          letterSpacing={layer.letterSpacing || 0}
          lineHeight={layer.lineHeight || 1.2}
          stroke={layer.strokeColor}
          strokeWidth={layer.strokeWidth}
          perfectDrawEnabled={false}
          onDblClick={(e: any) => {
            e.cancelBubble = true;
            const node = e.target as Konva.Text;
            if (!stageRef.current) return;
            createTextEditor({
              textNode: node,
              stage: stageRef.current,
              onCommit: (text) => {
                updateLayer(layer.id, { content: text } as Record<string, unknown>);
              },
            });
          }}
        />
      );
    }

    if (layer.type === "image") {
      return <ImageLayer key={layer.id} layer={layer} common={common} />;
    }

    if (layer.type === "shape") {
      if (layer.shapeType === "ellipse") {
        return (
          <Ellipse
            key={layer.id}
            id={layer.id}
            x={layer.x + layer.width / 2}
            y={layer.y + layer.height / 2}
            radiusX={layer.width / 2}
            radiusY={layer.height / 2}
            rotation={layer.rotation}
            opacity={layer.opacity}
            draggable={isSelectMode && !layer.locked}
            name="selectable"
            listening={!layer.locked}
            fill={layer.fillColor || "#333"}
            stroke={layer.borderColor || "transparent"}
            strokeWidth={layer.borderWidth || 0}
            onClick={(e: any) => onSelect(layer.id, e)}
            onTap={(e: any) => onSelect(layer.id, e)}
            dragBoundFunc={dragBound}
            onDragEnd={(e: any) => {
              const node = e.target;
              updateLayer(layer.id, {
                x: node.x() - layer.width / 2,
                y: node.y() - layer.height / 2,
              } as Record<string, unknown>);
            }}
            perfectDrawEnabled={false}
          />
        );
      }

      return (
        <Rect
          key={layer.id}
          id={layer.id}
          x={layer.x}
          y={layer.y}
          width={layer.width}
          height={layer.height}
          rotation={layer.rotation}
          opacity={layer.opacity}
          draggable={isSelectMode && !layer.locked}
          name="selectable"
          listening={!layer.locked}
          fill={layer.fillColor || "#333"}
          stroke={layer.borderColor || "transparent"}
          strokeWidth={layer.borderWidth || 0}
          cornerRadius={layer.shapeType === "rectangle" ? (layer.cornerRadius || 0) : 0}
          onClick={(e: any) => onSelect(layer.id, e)}
          onTap={(e: any) => onSelect(layer.id, e)}
          dragBoundFunc={dragBound}
          onDragEnd={(e: any) => {
            const node = e.target;
            updateLayer(layer.id, {
              x: node.x(),
              y: node.y(),
            } as Record<string, unknown>);
          }}
          perfectDrawEnabled={false}
        />
      );
    }

    return null;
  }

  function renderGroupNode(parentId: string | null): React.ReactNode[] {
    const items = parentMap.get(parentId) || [];
    return items.map((layer) => {
      if (layer.type === "group") {
        const collapsed = collapsedGroups.has(layer.id);
        return (
          <Group key={layer.id} id={layer.id} x={layer.x} y={layer.y} visible={layer.visible && !collapsed}>
            {renderGroupNode(layer.id)}
          </Group>
        );
      }
      return renderLayer(layer);
    }).flat();
  }

  return <>{renderGroupNode(null)}</>;
}

function ImageLayer({
  layer,
  common,
}: {
  layer: CardLayer;
  common: Record<string, unknown>;
}) {
  const src = (layer.content || layer.src || "") as string;
  const [image] = useImage(src, "anonymous");

  if (!image || !src) return null;

  return <KonvaImage key={layer.id} {...common} image={image} />;
}
