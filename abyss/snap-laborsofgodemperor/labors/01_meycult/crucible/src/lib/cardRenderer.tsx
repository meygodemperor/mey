import type { CardLayer, CardTemplate } from "./templateParser";
import { interpolateText } from "./templateParser";

interface RenderValues {
  [key: string]: string | number | undefined;
}

export function layerToStyle(layer: CardLayer): React.CSSProperties {
  const style: React.CSSProperties = {
    position: "absolute",
    left: layer.x,
    top: layer.y,
    width: layer.width,
    height: layer.height,
    opacity: layer.opacity,
    pointerEvents: layer.locked ? "none" : "auto",
  };

  if (layer.type === "text") {
    style.fontFamily = layer.fontFamily || "Space Grotesk";
    style.fontSize = layer.fontSize || 16;
    style.fontWeight = (layer.fontWeight as React.CSSProperties["fontWeight"]) || "normal";
    style.fontStyle = (layer.fontStyle as React.CSSProperties["fontStyle"]) || "normal";
    style.color = layer.color || "#ffffff";
    style.textAlign = layer.textAlign || "left";
    style.letterSpacing = layer.letterSpacing || 0;
    style.lineHeight = layer.lineHeight || 1.2;
    if (layer.strokeColor && layer.strokeWidth) {
      style.textShadow = `${layer.strokeColor} 0 0 ${layer.strokeWidth}px`;
    }
    style.display = "flex";
    style.alignItems = "flex-start";
  }

  if (layer.type === "image") {
    if (layer.fit === "tile") {
      style.objectFit = "none";
    } else {
      style.objectFit = (layer.fit || "cover") as React.CSSProperties["objectFit"];
    }
    if (layer.cornerRadius) {
      style.borderRadius = layer.cornerRadius;
    }
  }

  if (layer.type === "shape") {
    if (layer.fillColor) {
      style.backgroundColor = layer.fillColor;
    }
    if (layer.cornerRadius) {
      style.borderRadius = layer.cornerRadius;
    }
    if (layer.borderWidth && layer.borderColor) {
      style.border = `${layer.borderWidth}px solid ${layer.borderColor}`;
    }
  }

  return style;
}

export function renderLayerContent(
  layer: CardLayer,
  values: RenderValues,
): React.ReactNode {
  if (layer.type === "group") return null;

  if (layer.type === "text" && layer.content) {
    const text = interpolateText(layer.content, {
      ...values,
      [Symbol("")]: undefined,
    } as Record<string, string | number | undefined>);
    return text;
  }

  if (layer.type === "image" && layer.src) {
    const src = interpolateText(layer.src, {
      ...values,
      [Symbol("")]: undefined,
    } as Record<string, string | number | undefined>);
    return (
      <img
        src={src}
        alt={layer.name}
        style={{
          width: "100%",
          height: "100%",
          objectFit: (layer.fit === "tile" ? "none" : layer.fit || "cover") as React.CSSProperties["objectFit"],
          borderRadius: layer.cornerRadius || 0,
        }}
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }

  return null;
}

export function groupLayers(layers: CardLayer[]): CardLayer[] {
  const rootLayers = layers.filter((l) => !l.parent);
  const result: CardLayer[] = [];
  function walk(parentId: string | null) {
    const children = layers
      .filter((l) => l.parent === parentId)
      .sort((a, b) => a.zIndex - b.zIndex);
    for (const child of children) {
      result.push(child);
      if (child.type === "group") {
        walk(child.id);
      }
    }
  }
  walk(null);
  return result;
}

export function flattenLayerTree(
  layers: CardLayer[],
  collapsedGroups: Set<string> = new Set(),
): CardLayer[] {
  const result: CardLayer[] = [];
  function walk(parentId: string | null, depth: number) {
    const children = layers
      .filter((l) => l.parent === parentId)
      .sort((a, b) => a.zIndex - b.zIndex);
    for (const child of children) {
      result.push(child);
      if (child.type === "group" && !collapsedGroups.has(child.id)) {
        walk(child.id, depth + 1);
      }
    }
  }
  walk(null, 0);
  return result;
}

export function renderCardPreview(
  template: CardTemplate,
  values: RenderValues,
): React.ReactNode {
  const sortedLayers = [...template.layers].sort(
    (a, b) => a.zIndex - b.zIndex,
  );
  return (
    <div
      style={{
        width: template.metadata.card_width,
        height: template.metadata.card_height,
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#0a1a10",
        borderRadius: 12,
        fontFamily: "Space Grotesk, sans-serif",
      }}
    >
      {sortedLayers.map((layer) => {
        if (layer.type === "group") return null;
        const content = renderLayerContent(layer, values);
        if (!content) return null;
        return (
          <div key={layer.id} style={layerToStyle(layer)}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
